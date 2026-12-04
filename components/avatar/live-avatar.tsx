'use client'

import { useEffect, useRef, type RefObject } from 'react'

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

export function LiveAvatar({
  status,
  levelRef,
  label = 'Nadia, animated AI interviewer',
}: {
  status: AvatarStatus
  levelRef?: RefObject<number>
  label?: string
}) {
  const moodRef = useRef<Mood>(moodFor(status))
  const headRef = useRef<SVGGElement | null>(null)
  const bodyRef = useRef<SVGGElement | null>(null)
  const mouthRef = useRef<SVGEllipseElement | null>(null)
  const smileRef = useRef<SVGPathElement | null>(null)
  const lidLeftRef = useRef<SVGEllipseElement | null>(null)
  const lidRightRef = useRef<SVGEllipseElement | null>(null)
  const browLeftRef = useRef<SVGGElement | null>(null)
  const browRightRef = useRef<SVGGElement | null>(null)
  const gazeRef = useRef<SVGGElement | null>(null)
  const armRef = useRef<SVGGElement | null>(null)
  const glowRef = useRef<SVGCircleElement | null>(null)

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
    let mouth = 0
    let lid = 1
    let blinking = false
    let blinkStart = 0
    let nextBlink = last + 2200 + Math.random() * 2200

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt

      const mood = moodRef.current
      const level = Math.max(0, Math.min(1, levelRef?.current ?? 0))

      const syllable =
        Math.sin(t * 7.1) * 0.5 + Math.sin(t * 11.3 + 1.2) * 0.3 + Math.sin(t * 3.7) * 0.2
      const gate = Math.sin(t * 2.3) > 0.1 ? 1 : 0.2
      const targetMouth = mood === 'speaking' ? Math.max(0, syllable) * 0.9 * gate : 0
      mouth = lerp(mouth, targetMouth, dt * (mood === 'speaking' ? 16 : 9))

      let hx = 0
      let hy = 0
      let rot = 0
      let browLeft = 0
      let browRight = 0
      let gazeX = 0
      let gazeY = 0
      let arm = 0
      let glow = 0.12
      let smile = 0.8

      switch (mood) {
        case 'speaking':
          hx = Math.sin(t * 2.2) * 2 * motion
          hy = Math.sin(t * 3.1) * 1.4 * motion
          rot = Math.sin(t * 1.4) * 2.4 * motion
          browLeft = -1.2 * motion - Math.max(0, Math.sin(t * 2.6)) * 1.6
          browRight = browLeft
          gazeX = Math.sin(t * 0.9) * 0.8
          arm = -3 + Math.sin(t * 1.6) * 6 * motion
          glow = 0.3
          smile = 0.95 - mouth * 1.4
          break
        case 'listening':
          rot = 1.6 * motion + Math.sin(t * 0.8) * 1 * motion
          hy = Math.abs(Math.sin(t * 1.6)) * level * 3.2 * motion + Math.sin(t * 0.9) * 0.6
          browLeft = -1.1
          browRight = -1.1
          arm = 0
          glow = 0.16 + level * 0.4
          smile = 0.85
          break
        case 'thinking':
          rot = -4.5 * motion + Math.sin(t * 0.7)
          hy = -1.5 * motion
          browLeft = -3.2 * motion
          browRight = -0.6
          gazeX = -2.4
          gazeY = -1.6
          arm = -1.5
          glow = 0.14
          smile = 0.22
          break
        case 'evaluating':
          rot = 2.4
          hy = 1.6
          gazeY = 2.2
          browLeft = -0.5
          browRight = -0.5
          glow = 0.1
          smile = 0.3
          break
        case 'happy':
          rot = Math.sin(t * 1.6) * 2 * motion
          hy = Math.sin(t * 2.2) * 1.2 * motion
          browLeft = -2.6
          browRight = -2.6
          gazeY = -0.4
          glow = 0.26
          smile = 1
          break
        default:
          rot = Math.sin(t * 0.6) * 1.2 * motion
          hy = Math.sin(t * 0.9) * 1.1 * motion
          hx = Math.sin(t * 0.5) * 1.2 * motion
          gazeX = Math.sin(t * 0.35) * 1.4
          gazeY = Math.sin(t * 0.6) * 0.5
          glow = 0.12
          smile = 0.75
      }

      if (!blinking && now >= nextBlink) {
        blinking = true
        blinkStart = now
      }
      if (blinking) {
        const progress = (now - blinkStart) / 160
        if (progress >= 1) {
          blinking = false
          lid = 1
          nextBlink = now + 2400 + Math.random() * 3400
        } else {
          lid = Math.abs(1 - 2 * Math.min(1, progress))
        }
      }

      headRef.current?.setAttribute(
        'transform',
        `translate(${hx.toFixed(2)} ${hy.toFixed(2)}) rotate(${rot.toFixed(2)} 200 318)`
      )
      bodyRef.current?.setAttribute(
        'transform',
        `translate(0 ${(Math.sin(t * 1.1) * 1.1 * motion).toFixed(2)})`
      )
      mouthRef.current?.setAttribute('ry', (2.4 + mouth * 8.4 * motion).toFixed(2))
      mouthRef.current?.setAttribute('rx', (11.5 + mouth * 2.6 * motion).toFixed(2))
      smileRef.current?.setAttribute('opacity', Math.max(0.15, Math.min(1, smile)).toFixed(2))
      const lidTransform = `translate(0 181) scale(1 ${Math.max(0.04, lid).toFixed(3)}) translate(0 -181)`
      lidLeftRef.current?.setAttribute('transform', lidTransform)
      lidRightRef.current?.setAttribute('transform', lidTransform)
      browLeftRef.current?.setAttribute('transform', `translate(0 ${browLeft.toFixed(2)})`)
      browRightRef.current?.setAttribute('transform', `translate(0 ${browRight.toFixed(2)})`)
      gazeRef.current?.setAttribute(
        'transform',
        `translate(${gazeX.toFixed(2)} ${gazeY.toFixed(2)})`
      )
      armRef.current?.setAttribute('transform', `rotate(${arm.toFixed(2)} 292 430)`)
      glowRef.current?.setAttribute('opacity', (glow * (0.9 + motion * 0.1)).toFixed(2))

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [levelRef])

  return (
    <svg
      viewBox="0 0 400 520"
      role="img"
      aria-label={label}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="la-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f6d3b6" />
          <stop offset="100%" stopColor="#e6b08a" />
        </linearGradient>
        <linearGradient id="la-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b2518" />
          <stop offset="55%" stopColor="#2a1a11" />
          <stop offset="100%" stopColor="#1b100a" />
        </linearGradient>
        <linearGradient id="la-blazer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#232332" />
          <stop offset="100%" stopColor="#0f0f16" />
        </linearGradient>
        <radialGradient id="la-glow" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#10b981" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle ref={glowRef} cx="200" cy="200" r="190" fill="url(#la-glow)" opacity="0.12" />

      <g ref={bodyRef}>
        <path d="M96 520 C100 432 136 396 200 396 C264 396 300 432 304 520 Z" fill="url(#la-blazer)" />
        <path d="M172 400 L200 474 L228 400 C214 392 186 392 172 400 Z" fill="#f4ede1" />
        <path d="M172 400 L200 474 L188 404 Z" fill="#ded4c4" opacity="0.6" />
        <path d="M228 400 L200 474 L212 404 Z" fill="#ded4c4" opacity="0.6" />
        <path d="M152 412 C160 424 164 446 164 474" stroke="#33334a" strokeWidth="2" fill="none" opacity="0.7" />
        <path d="M248 412 C240 424 236 446 236 474" stroke="#33334a" strokeWidth="2" fill="none" opacity="0.7" />
        <path d="M104 520 C100 470 104 440 122 420 L146 432 C132 452 128 486 130 520 Z" fill="#17171f" />
        <g ref={armRef}>
          <path d="M296 520 C300 470 296 440 278 420 L254 432 C268 452 272 486 270 520 Z" fill="#17171f" />
        </g>
      </g>

      <g ref={headRef}>
        <ellipse cx="200" cy="190" rx="90" ry="98" fill="url(#la-hair)" />
        <path d="M128 150 C120 190 122 236 136 262 C126 226 126 186 132 156 Z" fill="url(#la-hair)" />
        <path d="M272 150 C280 190 278 236 264 262 C274 226 274 186 268 156 Z" fill="url(#la-hair)" />
        <ellipse cx="127" cy="206" rx="10" ry="15" fill="#e0a982" />
        <ellipse cx="273" cy="206" rx="10" ry="15" fill="#e0a982" />
        <ellipse cx="127" cy="206" rx="5" ry="8" fill="#c98f6b" />
        <ellipse cx="273" cy="206" rx="5" ry="8" fill="#c98f6b" />

        <path d="M180 296 L180 340 C180 356 220 356 220 340 L220 296 Z" fill="#e5b18c" />
        <ellipse cx="200" cy="306" rx="22" ry="8" fill="#d99f78" opacity="0.5" />

        <ellipse cx="200" cy="196" rx="72" ry="84" fill="url(#la-skin)" />
        <path
          d="M128 160 C130 106 168 82 200 82 C232 82 270 106 272 160 C262 128 236 112 200 112 C164 112 138 128 128 160 Z"
          fill="url(#la-hair)"
        />
        <path d="M140 118 C160 96 240 96 260 118 C240 106 160 106 140 118 Z" fill="#4a3122" opacity="0.55" />

        <ellipse cx="150" cy="224" rx="13" ry="8" fill="#e79a75" opacity="0.3" />
        <ellipse cx="250" cy="224" rx="13" ry="8" fill="#e79a75" opacity="0.3" />

        <ellipse cx="169" cy="191" rx="15.5" ry="9.5" fill="#fbf8f4" />
        <ellipse cx="231" cy="191" rx="15.5" ry="9.5" fill="#fbf8f4" />

        <g ref={gazeRef}>
          <circle cx="169" cy="191" r="6.4" fill="#6b4a33" />
          <circle cx="169" cy="191" r="3" fill="#241610" />
          <circle cx="171" cy="188.5" r="1.7" fill="#ffffff" opacity="0.9" />
          <circle cx="231" cy="191" r="6.4" fill="#6b4a33" />
          <circle cx="231" cy="191" r="3" fill="#241610" />
          <circle cx="233" cy="188.5" r="1.7" fill="#ffffff" opacity="0.9" />
        </g>

        <path d="M153 185 C160 179 178 179 185 186" stroke="#33200f" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M215 186 C222 179 240 179 247 185" stroke="#33200f" strokeWidth="2.6" fill="none" strokeLinecap="round" />

        <ellipse ref={lidLeftRef} cx="169" cy="191" rx="16" ry="10" fill="url(#la-skin)" />
        <ellipse ref={lidRightRef} cx="231" cy="191" rx="16" ry="10" fill="url(#la-skin)" />

        <g ref={browLeftRef}>
          <path d="M154 170 C162 164 178 164 186 169" stroke="#4b2f1e" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        </g>
        <g ref={browRightRef}>
          <path d="M214 169 C222 164 238 164 246 170" stroke="#4b2f1e" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        </g>

        <path d="M199 200 C197 212 193 219 200 221 C205 222 209 219 207 216" stroke="#d69b74" strokeWidth="3" fill="none" strokeLinecap="round" />

        <path
          ref={smileRef}
          d="M179 247 C190 259 210 259 221 247"
          stroke="#a84950"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          opacity="0.8"
        />
        <ellipse ref={mouthRef} cx="200" cy="250" rx="11.5" ry="2.4" fill="#5f2329" />
        <ellipse cx="200" cy="252" rx="7" ry="2" fill="#c2646b" opacity="0.85" />
        <path d="M186 256 C194 261 206 261 214 256" stroke="#c9797d" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.55" />

        <circle cx="127" cy="226" r="3" fill="#c9a24c" stroke="#a37f33" strokeWidth="1" />
        <circle cx="273" cy="226" r="3" fill="#c9a24c" stroke="#a37f33" strokeWidth="1" />
      </g>
    </svg>
  )
}
