'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'

export type ShowcaseItem = {
  key: string
  label: string
  title: string
  body: string
  bullets: string[]
  Icon: React.ComponentType<{ className?: string }>
  screen: React.ReactNode
}

const ROTATE_MS = 7000

/**
 * A feature explorer: a list of features on one side and the matching product screen on
 * the other. It advances on its own, pauses while hovered or focused, and any item can be
 * picked directly.
 */
export function FeatureShowcase({
  items,
  reverse = false,
}: {
  items: ShowcaseItem[]
  reverse?: boolean
}) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()
  const autoplay = !paused && !reduceMotion

  useEffect(() => {
    if (!autoplay) return
    const timer = window.setTimeout(() => setActive((index) => (index + 1) % items.length), ROTATE_MS)
    return () => window.clearTimeout(timer)
  }, [active, autoplay, items.length])

  const current = items[active]

  return (
    <div
      className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className={reverse ? 'lg:order-2' : ''} role="tablist" aria-orientation="vertical">
        {items.map((item, index) => {
          const selected = index === active
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActive(index)}
              className={`relative w-full overflow-hidden rounded-2xl p-5 text-start transition-colors ${
                selected ? 'bg-white shadow-el-card-full' : 'hover:bg-white/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    selected ? 'bg-el-black text-white' : 'bg-el-near-white text-el-dark-gray ring-1 ring-black/[0.05]'
                  }`}
                >
                  <item.Icon className="h-[18px] w-[18px]" />
                </span>
                <span className={`text-[16px] font-semibold ${selected ? 'text-el-black' : 'text-el-dark-gray'}`}>
                  {item.label}
                </span>
              </div>
              <AnimatePresence initial={false}>
                {selected ? (
                  <motion.div
                    key="details"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="mt-3 text-[14px] leading-[1.6] text-el-dark-gray">{item.body}</p>
                    <ul className="mt-3 space-y-1.5">
                      {item.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-2 text-[13.5px] text-el-dark-gray">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-el-black" aria-hidden="true" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
              {selected && autoplay ? (
                <motion.span
                  key={`progress-${active}`}
                  className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-el-black/70"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: ROTATE_MS / 1000, ease: 'linear' }}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          )
        })}
      </div>

      <div
        className={`grid [&>*]:col-start-1 [&>*]:row-start-1 ${reverse ? 'lg:order-1' : ''}`}
        role="tabpanel"
        aria-label={current.title}
      >
        {/* Old and new screens share one grid cell, so they crossfade without a layout jump. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={current.key}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            {current.screen}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Hero carousel: the same screens, cycling with labelled dots underneath. */
export function ScreenCarousel({ items }: { items: Array<{ key: string; label: string; screen: React.ReactNode }> }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (paused || reduceMotion) return
    const timer = window.setTimeout(() => setActive((index) => (index + 1) % items.length), 5000)
    return () => window.clearTimeout(timer)
  }, [active, paused, reduceMotion, items.length])

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="grid content-center sm:min-h-[400px] [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          <motion.div
            key={items[active].key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            {items[active].screen}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2" role="tablist">
        {items.map((item, index) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={index === active}
            onClick={() => setActive(index)}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
              index === active ? 'bg-el-black text-white' : 'bg-white text-el-dark-gray ring-1 ring-black/[0.06] hover:text-el-black'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
