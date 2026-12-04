'use client'

import { useEffect, useRef, type RefObject } from 'react'

const BAR_COUNT = 5

export function MicMeter({
  active,
  levelRef,
}: {
  active: boolean
  levelRef: RefObject<number>
}) {
  const barsRef = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    if (!active) {
      levelRef.current = 0
      return
    }

    let cancelled = false
    let stream: MediaStream | null = null
    let context: AudioContext | null = null
    let frame = 0

    const AudioContextCtor =
      typeof window !== 'undefined'
        ? window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined

    if (!navigator.mediaDevices?.getUserMedia || !AudioContextCtor) return

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop())
          return
        }
        stream = media
        context = new AudioContextCtor()
        const source = context.createMediaStreamSource(media)
        const analyser = context.createAnalyser()
        analyser.fftSize = 512
        source.connect(analyser)
        const buffer = new Uint8Array(analyser.frequencyBinCount)

        const tick = () => {
          analyser.getByteTimeDomainData(buffer)
          let sum = 0
          for (let index = 0; index < buffer.length; index += 1) {
            const value = (buffer[index] - 128) / 128
            sum += value * value
          }
          const level = Math.min(1, Math.sqrt(sum / buffer.length) * 4)
          levelRef.current = level

          barsRef.current.forEach((bar, index) => {
            if (!bar) return
            const lift = 0.55 + ((index * 37) % 10) / 18
            bar.style.height = `${Math.round(4 + level * 22 * lift)}px`
          })

          frame = requestAnimationFrame(tick)
        }
        tick()
      })
      .catch(() => {})

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
      context?.close().catch(() => {})
      levelRef.current = 0
    }
  }, [active, levelRef])

  if (!active) return null

  return (
    <span className="flex items-end gap-[3px]" aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, index) => (
        <span
          key={index}
          ref={(element) => {
            barsRef.current[index] = element
          }}
          className="w-[3px] rounded-full bg-white/80 transition-[height] duration-75 ease-out"
          style={{ height: 4 }}
        />
      ))}
    </span>
  )
}
