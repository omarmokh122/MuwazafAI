'use client'

import Image from 'next/image'
import { useEffect, useRef, type RefObject } from 'react'
import type { SpeechSignal } from './use-nadia-voice'

export type AvatarStatus =
  | 'idle'
  | 'starting'
  | 'thinking'
  | 'speaking'
  | 'listening'
  | 'evaluating'
  | 'done'

type Mood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'evaluating' | 'happy'

function moodFor(status: AvatarStatus): Mood {
  if (status === 'done') return 'happy'
  if (status === 'evaluating') return 'evaluating'
  if (status === 'thinking' || status === 'starting') return 'thinking'
  if (status === 'listening') return 'listening'
  if (status === 'speaking') return 'speaking'
  return 'idle'
}

function lerp(current: number, target: number, factor: number): number {
  return current + (target - current) * Math.min(1, factor)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

const FRAMES = {
  base: '/images/avatar/nadia/nadia-neutral.jpg',
  blinkA: '/images/avatar/nadia/nadia-blink.jpg',
  blinkB: '/images/avatar/nadia/nadia-blink-alt.jpg',
  mid: '/images/avatar/nadia/nadia-talk-mid.jpg',
  open: '/images/avatar/nadia/nadia-talk-open.jpg',
}

/**
 * Photoreal presenter rig: crossfades five matching portrait frames
 * (eyes open / eyes closed / lips closed / mid-vowel / wide vowel) from a
 * speech envelope plus a randomized blink schedule, and adds breathing, sway
 * and attentive nodding so the still photograph reads as a person talking.
 * Frames share one identity, wardrobe, lighting and framing, generated from a
 * single base portrait.
 */
export function RealAvatar({
  status,
  levelRef,
  speechRef,
  label = 'Nadia, AI interviewer',
}: {
  status: AvatarStatus
  levelRef?: RefObject<number>
  /** Loudness of Nadia's own voice; when driven, the mouth follows the real audio. */
  speechRef?: RefObject<SpeechSignal>
  label?: string
}) {
  const moodRef = useRef<Mood>(moodFor(status))
  const stageRef = useRef<HTMLDivElement | null>(null)
  const midRef = useRef<HTMLImageElement | null>(null)
  const openRef = useRef<HTMLImageElement | null>(null)
  const blinkARef = useRef<HTMLImageElement | null>(null)
  const blinkBRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    moodRef.current = moodFor(status)
  }, [status])

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const motion = reduced ? 0.2 : 1

    let frame = 0
    let last = performance.now()
    let t = 0
    let mid = 0
    let open = 0
    let blink = 0
    let blinkAlt = false
    let blinkStart = -1
    let blinkEnd = 0
    let nextBlink = 1.5 + Math.random() * 3.5
    const phase = Math.random() * 10

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt

      const mood = moodRef.current
      const level = clamp(levelRef?.current ?? 0, 0, 1)

      // Blinks are a silent nod: the closed-eye frames carry a slight head
      // dip, and listening gets a slower, more attentive blink.
      if (t >= nextBlink) {
        blinkAlt = !blinkAlt
        blinkStart = t
        blinkEnd =
          t + (mood === 'listening' ? 0.28 + Math.random() * 0.12 : 0.14 + Math.random() * 0.08)
        nextBlink = blinkEnd + 2.1 + Math.random() * 3.6
      }
      if (t >= blinkStart && t < blinkEnd) {
        const u = (t - blinkStart) / (blinkEnd - blinkStart)
        blink = smoothstep(0, 0.3, u) * (1 - smoothstep(0.55, 1, u))
      } else {
        blink = 0
      }

      // Speech envelope: two fast syllable carriers plus a slow phrase gate,
      // so the mouth flutters in words and rests between them.
      const syllable =
        Math.sin(t * 8.4 + phase) * 0.45 +
        Math.sin(t * 13.7 + phase * 1.7) * 0.35 +
        Math.sin(t * 3.9 + phase * 0.6) * 0.2
      const phraseGate = smoothstep(-0.35, 0.25, Math.sin(t * 1.65 + phase))
      const speaking =
        mood === 'speaking'
          ? clamp(syllable * 1.35, 0, 1) * (0.25 + 0.75 * phraseGate)
          : 0

      // Prefer the real voice envelope; the synthetic one only covers silent playback.
      const voice = speechRef?.current
      const voiceLevel = voice?.driven ? clamp(voice.level, 0, 1) : null
      const drive = mood === 'speaking' && voiceLevel !== null ? voiceLevel : speaking
      const targetMid =
        voiceLevel !== null && mood === 'speaking' ? smoothstep(0.03, 0.28, drive) : speaking
      const targetOpen =
        voiceLevel !== null && mood === 'speaking'
          ? smoothstep(0.26, 0.68, drive)
          : smoothstep(0.45, 0.92, speaking)
      mid = lerp(mid, targetMid, dt * (mood === 'speaking' ? 18 : 10))
      open = lerp(open, targetOpen, dt * (mood === 'speaking' ? 18 : 10))

      let hx = 0
      let hy = 0
      let rot = 0
      let scale = 1.02

      switch (mood) {
        case 'speaking':
          // Stressed syllables come with a small downward nod, like a person talking.
          hx = Math.sin(t * 1.9) * 2.4 * motion
          hy = (Math.sin(t * 2.7) * 1.8 + drive * 2.2) * motion
          rot = Math.sin(t * 1.2) * 0.5 * motion
          scale = 1.02 + Math.sin(t * 2.3) * 0.003 * motion
          break
        case 'listening':
          hx = Math.sin(t * 0.7) * 1.4 * motion
          hy = level * 4.2 * motion + Math.sin(t * 0.9) * 0.8
          rot = Math.sin(t * 0.55) * 0.28 * motion
          scale = 1.02
          break
        case 'thinking':
          hx = -2.2 * motion
          hy = -1.6 * motion
          rot = -0.9 * motion + Math.sin(t * 0.6) * 0.2
          scale = 1.015
          break
        case 'evaluating':
          hy = 1.4
          rot = 0.35
          scale = 1.015
          break
        case 'happy':
          hy = Math.sin(t * 2) * 1.4 * motion
          rot = Math.sin(t * 1.5) * 0.35 * motion
          scale = 1.025
          break
        default:
          hx = Math.sin(t * 0.5) * 1.6 * motion
          hy = Math.sin(t * 0.85) * 1.3 * motion
          rot = Math.sin(t * 0.6) * 0.3 * motion
          scale = 1.02 + Math.sin(t * 1.1) * 0.0025 * motion
      }

      const stage = stageRef.current
      if (stage) {
        stage.style.transform = `translate3d(${hx.toFixed(2)}px, ${hy.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`
        stage.style.filter =
          mood === 'evaluating' || mood === 'thinking'
            ? 'brightness(0.94) saturate(0.96)'
            : 'none'
      }
      if (midRef.current) midRef.current.style.opacity = mid.toFixed(3)
      if (openRef.current) openRef.current.style.opacity = open.toFixed(3)
      if (blinkARef.current) blinkARef.current.style.opacity = (blinkAlt ? 0 : blink).toFixed(3)
      if (blinkBRef.current) blinkBRef.current.style.opacity = (blinkAlt ? blink : 0).toFixed(3)

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [levelRef, speechRef])

  return (
    <div role="img" aria-label={label} className="relative h-full w-full overflow-hidden bg-[#0e0e15]">
      <div ref={stageRef} className="absolute inset-0 will-change-transform">
        <Image
          src={FRAMES.base}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 480px, 100vw"
          className="select-none object-cover object-top"
          draggable={false}
        />
        <Image
          ref={midRef}
          src={FRAMES.mid}
          alt=""
          fill
          sizes="(min-width: 1024px) 480px, 100vw"
          className="select-none object-cover object-top opacity-0"
          draggable={false}
        />
        <Image
          ref={openRef}
          src={FRAMES.open}
          alt=""
          fill
          sizes="(min-width: 1024px) 480px, 100vw"
          className="select-none object-cover object-top opacity-0"
          draggable={false}
        />
        <Image
          ref={blinkARef}
          src={FRAMES.blinkA}
          alt=""
          fill
          sizes="(min-width: 1024px) 480px, 100vw"
          className="select-none object-cover object-top opacity-0"
          draggable={false}
        />
        <Image
          ref={blinkBRef}
          src={FRAMES.blinkB}
          alt=""
          fill
          sizes="(min-width: 1024px) 480px, 100vw"
          className="select-none object-cover object-top opacity-0"
          draggable={false}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_20%,transparent_45%,rgba(6,10,9,0.5)_100%)]" />
    </div>
  )
}
