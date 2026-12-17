import { z } from 'zod'

// Interviewer settings a company controls on any paid plan. The full workflow
// (persona and playbook) stays a Growth feature; see lib/billing/plans.ts.

/** Gemini TTS voices offered to companies. The voice route only accepts these. */
export const INTERVIEWER_VOICES = [
  { id: 'Sulafat', label: 'Warm' },
  { id: 'Kore', label: 'Firm' },
  { id: 'Despina', label: 'Smooth' },
  { id: 'Erinome', label: 'Clear' },
  { id: 'Gacrux', label: 'Mature' },
] as const

export type InterviewerVoice = (typeof INTERVIEWER_VOICES)[number]['id']

const VOICE_IDS = INTERVIEWER_VOICES.map((voice) => voice.id) as [InterviewerVoice, ...InterviewerVoice[]]

export const INTERVIEW_LENGTHS = {
  short: { turns: 5, label: 'Short · about 10 minutes' },
  standard: { turns: 8, label: 'Standard · about 20 minutes' },
  in_depth: { turns: 12, label: 'In depth · about 30 minutes' },
} as const

export const INTERVIEW_TONES = {
  warm: { label: 'Warm', prompt: 'Be warm and encouraging while staying professional. Put nervous candidates at ease.' },
  balanced: { label: 'Balanced', prompt: 'Be friendly, direct and professional.' },
  rigorous: {
    label: 'Rigorous',
    prompt: 'Be precise and demanding: push for depth, numbers and trade-offs, while staying respectful.',
  },
} as const

export const INTERVIEW_LANGUAGES = {
  auto: { label: "Candidate's language", prompt: 'Interview in the language the candidate answers in. Start in the language of the job description.' },
  en: { label: 'English', prompt: 'Conduct the whole interview in English.' },
  ar: { label: 'Arabic', prompt: 'Conduct the whole interview in Arabic, using clear Modern Standard Arabic that Lebanese candidates find natural.' },
} as const

export const interviewerVoiceSchema = z.enum(VOICE_IDS)

export const interviewerSettingsSchema = z
  .object({
    voice: interviewerVoiceSchema.default('Sulafat'),
    language: z.enum(['auto', 'en', 'ar']).default('auto'),
    tone: z.enum(['warm', 'balanced', 'rigorous']).default('balanced'),
    length: z.enum(['short', 'standard', 'in_depth']).default('standard'),
    focusAreas: z.array(z.string().trim().min(2).max(60)).max(6).default([]),
    greeting: z.string().trim().max(240).default(''),
  })
  .strict()

export type InterviewerSettings = z.infer<typeof interviewerSettingsSchema>

export const DEFAULT_INTERVIEWER_SETTINGS: InterviewerSettings = interviewerSettingsSchema.parse({})

/** Stored settings are re-validated on read; anything invalid falls back to defaults. */
export function parseInterviewerSettings(raw: unknown): InterviewerSettings {
  const parsed = interviewerSettingsSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : DEFAULT_INTERVIEWER_SETTINGS
}

/** Body of PUT /api/company/interviewer/settings. */
export const companyInterviewerSettingsSaveSchema = z
  .object({
    name: z.string().trim().min(2).max(40),
    tagline: z.string().trim().max(160).nullable(),
    settings: interviewerSettingsSchema,
  })
  .strict()
