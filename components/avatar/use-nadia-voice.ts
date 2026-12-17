'use client'

import { useCallback, useEffect, useRef } from 'react'

export type SpeechSignal = {
  /** 0..1 loudness of what Nadia is saying right now. */
  level: number
  /** True while the level comes from real audio, so the face can lip-sync to it. */
  driven: boolean
}

type SpeakOptions = {
  language: 'en' | 'ar'
  rate?: number
  /** A company's chosen voice; the server validates it. */
  voice?: string | null
  /** The company's interview tone; shapes how the voice is delivered. */
  tone?: 'warm' | 'balanced' | 'rigorous' | null
  onStart?: () => void
  onEnd?: () => void
}

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }

/**
 * Nadia's voice. Plays natural Gemini speech through the Web Audio API and
 * publishes its loudness for lip-sync; falls back to the browser's speech
 * synthesis (with word-boundary mouth pulses) when server voice is unavailable.
 */
export function useNadiaVoice() {
  const signalRef = useRef<SpeechSignal>({ level: 0, driven: false })
  const contextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const frameRef = useRef(0)
  const tokenRef = useRef(0)
  const serverVoiceRef = useRef(true)
  const fetchAbortRef = useRef<AbortController | null>(null)

  const stopMeter = useCallback(() => {
    cancelAnimationFrame(frameRef.current)
    signalRef.current = { level: 0, driven: false }
  }, [])

  const stop = useCallback(() => {
    tokenRef.current += 1
    fetchAbortRef.current?.abort()
    fetchAbortRef.current = null
    try {
      sourceRef.current?.stop()
    } catch {
      // Already stopped.
    }
    sourceRef.current = null
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    stopMeter()
  }, [stopMeter])

  /** Call from a click handler so browsers allow audio playback later. */
  const prime = useCallback(() => {
    if (typeof window === 'undefined') return
    if (!contextRef.current) {
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
      if (!Ctor) return
      contextRef.current = new Ctor()
    }
    void contextRef.current.resume().catch(() => undefined)
  }, [])

  const speakWithBrowser = useCallback(
    (text: string, options: SpeakOptions, token: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        options.onEnd?.()
        return
      }
      const voiceLanguage = options.language === 'ar' ? 'ar-LB' : 'en-US'
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = voiceLanguage
      utterance.rate = options.rate ?? 1

      const voices = window.speechSynthesis.getVoices()
      const prefix = voiceLanguage.slice(0, 2).toLowerCase()
      const preferred = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix))
      const natural =
        preferred.find((voice) => /natural|neural|premium|enhanced|samantha|google/i.test(voice.name)) ??
        preferred.find((voice) => voice.lang.toLowerCase() === voiceLanguage.toLowerCase()) ??
        preferred[0]
      if (natural) utterance.voice = natural

      // Each word boundary opens the mouth, then it relaxes until the next word.
      let pulse = 0
      const decay = () => {
        pulse *= 0.86
        signalRef.current = { level: pulse, driven: true }
        frameRef.current = requestAnimationFrame(decay)
      }
      utterance.onstart = () => {
        if (token !== tokenRef.current) return
        options.onStart?.()
        frameRef.current = requestAnimationFrame(decay)
      }
      utterance.onboundary = () => {
        pulse = 0.55 + Math.random() * 0.4
      }
      const finish = () => {
        if (token !== tokenRef.current) return
        stopMeter()
        options.onEnd?.()
      }
      utterance.onend = finish
      utterance.onerror = finish
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(utterance)
    },
    [stopMeter]
  )

  const speak = useCallback(
    async (text: string, options: SpeakOptions) => {
      stop()
      const token = tokenRef.current
      const context = contextRef.current

      if (serverVoiceRef.current && context) {
        const controller = new AbortController()
        fetchAbortRef.current = controller
        try {
          const response = await fetch('/api/agents/avatar/voice', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: text.slice(0, 1_500),
              ...(options.voice ? { voice: options.voice } : {}),
              ...(options.tone ? { tone: options.tone } : {}),
            }),
            signal: controller.signal,
          })
          if (response.status === 503) serverVoiceRef.current = false
          if (!response.ok) throw new Error('voice unavailable')

          const buffer = await context.decodeAudioData(await response.arrayBuffer())
          if (token !== tokenRef.current) return
          await context.resume().catch(() => undefined)

          const source = context.createBufferSource()
          source.buffer = buffer
          source.playbackRate.value = Math.min(1.15, Math.max(0.85, options.rate ?? 1))
          const analyser = context.createAnalyser()
          analyser.fftSize = 512
          analyser.smoothingTimeConstant = 0.55
          source.connect(analyser)
          analyser.connect(context.destination)
          sourceRef.current = source

          const samples = new Float32Array(analyser.fftSize)
          const meter = () => {
            analyser.getFloatTimeDomainData(samples)
            let sum = 0
            for (const sample of samples) sum += sample * sample
            const rms = Math.sqrt(sum / samples.length)
            signalRef.current = { level: Math.min(1, rms * 5.5), driven: true }
            frameRef.current = requestAnimationFrame(meter)
          }

          source.onended = () => {
            if (token !== tokenRef.current) return
            sourceRef.current = null
            stopMeter()
            options.onEnd?.()
          }
          options.onStart?.()
          frameRef.current = requestAnimationFrame(meter)
          source.start()
          return
        } catch {
          if (token !== tokenRef.current || controller.signal.aborted) return
          // Fall through to the browser voice.
        }
      }

      speakWithBrowser(text, options, token)
    },
    [speakWithBrowser, stop, stopMeter]
  )

  useEffect(
    () => () => {
      stop()
      void contextRef.current?.close().catch(() => undefined)
    },
    [stop]
  )

  return { speak, stop, prime, signalRef }
}
