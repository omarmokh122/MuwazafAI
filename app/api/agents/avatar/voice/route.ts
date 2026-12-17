import { z } from 'zod'
import { interviewerVoiceSchema } from '@/lib/company-interviewer/settings'
import { describeError, logEvent } from '@/lib/observability/logger'
import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError } from '@/lib/security/http'

export const runtime = 'nodejs'
export const maxDuration = 30

// Nadia's voice: Gemini text-to-speech. The model and voice are configurable so a
// deployment can follow Google's model updates without a code change. When this
// route fails, the browser falls back to its built-in speech synthesis.
const TTS_MODEL = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-tts'
const TTS_VOICE = process.env.GEMINI_TTS_VOICE?.trim() || 'Sulafat'
const TTS_STYLE = 'warm, calm and professional, like an experienced recruiter in a video interview'
const TTS_TIMEOUT_MS = 20_000

const voiceSchema = z
  .object({
    text: z.string().trim().min(1).max(1_500),
    // Only voices offered to companies are accepted; anything else is rejected by the schema.
    voice: interviewerVoiceSchema.optional(),
  })
  .strict()

type TtsResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> }
  }>
}

function requestBody(text: string, voice: string, legacyVoiceField: boolean) {
  return {
    contents: [{ role: 'user', parts: [{ text, speech_metadata: { style: TTS_STYLE } }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: legacyVoiceField
          ? { prebuiltVoiceConfig: { voiceName: voice } }
          : { voice },
      },
    },
  }
}

async function callTts(
  apiKey: string,
  text: string,
  voice: string,
  legacyVoiceField: boolean,
  signal: AbortSignal
) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(TTS_MODEL)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(requestBody(text, voice, legacyVoiceField)),
      signal,
      cache: 'no-store',
    }
  )
}

/** Wrap headerless 16-bit mono PCM in a WAV container so browsers can play it. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

function toWav(base64: string, mimeType: string | undefined): Buffer {
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.subarray(0, 4).toString('ascii') === 'RIFF') return bytes
  const rate = Number(/rate=(\d+)/i.exec(mimeType ?? '')?.[1] ?? 24_000)
  return pcmToWav(bytes, Number.isFinite(rate) && rate > 0 ? rate : 24_000)
}

export const POST = withJsonGuard(
  { scope: 'agents:avatar:voice', schema: voiceSchema, limit: 40, windowMs: 60_000, maxBytes: 8 * 1024 },
  async (request, data) => {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return apiError('Voice is not configured on this deployment.', 503)

    const timeout = AbortSignal.timeout(TTS_TIMEOUT_MS)
    const signal = AbortSignal.any([request.signal, timeout])

    try {
      let response = await callTts(apiKey, data.text, data.voice ?? TTS_VOICE, false, signal)
      // Older TTS models only accept the prebuiltVoiceConfig form.
      if (response.status === 400) response = await callTts(apiKey, data.text, data.voice ?? TTS_VOICE, true, signal)
      if (!response.ok) {
        await logEvent('warn', 'avatar_voice_failed', { status: response.status, model: TTS_MODEL })
        return apiError('Voice is unavailable right now.', 502)
      }

      const payload = (await response.json()) as TtsResponse
      const inline = payload.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)
        ?.inlineData
      if (!inline?.data) return apiError('Voice is unavailable right now.', 502)

      const wav = toWav(inline.data, inline.mimeType)
      return new Response(new Uint8Array(wav), {
        headers: {
          'Content-Type': 'audio/wav',
          'Content-Length': String(wav.length),
          'Cache-Control': 'no-store',
        },
      })
    } catch (error) {
      await logEvent('warn', 'avatar_voice_failed', { error: describeError(error), model: TTS_MODEL })
      return apiError('Voice is unavailable right now.', 502)
    }
  }
)
