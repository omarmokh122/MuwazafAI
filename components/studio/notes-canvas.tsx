'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link2, Unlink } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { StudioCanvas, StudioNote } from '@/lib/studio/types'

const NOTE_W = 224
const NOTE_H = 148
const CANVAS_W = 1600
const CANVAS_H = 1000

const NOTE_COLORS: Record<string, string> = {
  amber: '#fdf1e4',
  cyan: '#e8f0fb',
  emerald: '#e9f6ef',
  rose: '#fdecec',
  violet: '#f0eafc',
  plain: '#ffffff',
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function NotesCanvas({
  canvas,
  selectedId,
  onSelect,
  onMove,
  onToggleLink,
}: {
  canvas: StudioCanvas
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
  onToggleLink: (from: string, to: string) => void
}) {
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(null)
  const moved = useRef(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLinkFrom(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const noteMap = new Map(canvas.notes.map((note) => [note.id, note]))

  const startDrag = (event: ReactPointerEvent, note: StudioNote) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest('button')) return
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    drag.current = { id: note.id, sx: event.clientX, sy: event.clientY, ox: note.x, oy: note.y }
    moved.current = false
    onSelect(note.id)
  }

  const handleMove = (event: ReactPointerEvent) => {
    const state = drag.current
    if (!state) return
    if (Math.abs(event.clientX - state.sx) + Math.abs(event.clientY - state.sy) > 4) {
      moved.current = true
    }
    onMove(
      state.id,
      clamp(state.ox + event.clientX - state.sx, 8, CANVAS_W - NOTE_W - 8),
      clamp(state.oy + event.clientY - state.sy, 8, CANVAS_H - NOTE_H - 8)
    )
  }

  const clickNote = (note: StudioNote) => {
    if (linkFrom) {
      if (linkFrom !== note.id) {
        onToggleLink(linkFrom, note.id)
        setLinkFrom(null)
      }
      return
    }
    if (selectedId === note.id) {
      setLinkFrom(note.id)
    } else {
      onSelect(note.id)
    }
  }

  return (
    <div
      className="relative h-full w-full overflow-auto rounded-[10px] bg-el-near-white shadow-el-inset-edge"
      onPointerMove={handleMove}
      onPointerUp={() => {
        drag.current = null
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onSelect(null)
          setLinkFrom(null)
        }
      }}
    >
      <div className="sticky left-3 top-3 z-20 w-fit rounded-[6px] bg-el-white px-3 py-1.5 text-[11px] text-el-warm-gray shadow-el-inset-edge">
        {linkFrom
          ? 'Click another note to link or unlink it. Press Esc to cancel.'
          : 'Select a note, then click it again to link it to another note. Drag to arrange.'}
      </div>

      <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H }}>
        <svg className="absolute inset-0" width={CANVAS_W} height={CANVAS_H} aria-hidden="true">
          {canvas.links.map((link) => {
            const from = noteMap.get(link.from)
            const to = noteMap.get(link.to)
            if (!from || !to) return null
            const x1 = from.x + NOTE_W / 2
            const y1 = from.y + NOTE_H / 2
            const x2 = to.x + NOTE_W / 2
            const y2 = to.y + NOTE_H / 2
            return (
              <line
                key={link.id}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#b8b2a9"
                strokeWidth={1.5}
                strokeDasharray={from.id === linkFrom || to.id === linkFrom ? '0' : '6 4'}
              />
            )
          })}
        </svg>

        {canvas.notes.map((note) => {
          const isSelected = note.id === selectedId
          const isLinkTarget = linkFrom && linkFrom !== note.id
          return (
            <div
              key={note.id}
              role="button"
              tabIndex={0}
              aria-label={`Note: ${note.text.slice(0, 40) || 'empty'}`}
              onPointerDown={(event) => startDrag(event, note)}
              onClick={(event) => {
                event.stopPropagation()
                if (moved.current) {
                  moved.current = false
                  return
                }
                clickNote(note)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  clickNote(note)
                }
              }}
              className={cn(
                'absolute flex select-none flex-col rounded-[10px] border p-3 shadow-el-card transition-shadow',
                isSelected ? 'border-el-black ring-2 ring-el-black/10' : 'border-el-border-light',
                isLinkTarget && 'border-dashed border-[#1d6b45]'
              )}
              style={{
                left: note.x,
                top: note.y,
                width: NOTE_W,
                height: NOTE_H,
                backgroundColor: NOTE_COLORS[note.color] ?? NOTE_COLORS.plain,
              }}
            >
              <p className="line-clamp-5 whitespace-pre-wrap break-words text-[12px] leading-snug text-el-black">
                {note.text || 'Empty note — select it to write.'}
              </p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <span className="text-[10px] font-medium uppercase tracking-wide text-el-warm-gray">
                  {canvas.links.filter((link) => link.from === note.id || link.to === note.id).length} links
                </span>
                <button
                  type="button"
                  aria-label={linkFrom === note.id ? 'Cancel linking' : 'Link this note'}
                  onClick={(event) => {
                    event.stopPropagation()
                    setLinkFrom(linkFrom === note.id ? null : note.id)
                  }}
                  className={cn(
                    'rounded-full p-1 transition-colors',
                    linkFrom === note.id
                      ? 'bg-el-black text-white'
                      : 'text-el-warm-gray hover:bg-el-white/70 hover:text-el-black'
                  )}
                >
                  {linkFrom === note.id ? <Unlink className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )
        })}

        {!canvas.notes.length && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[13px] text-el-warm-gray">Add your first note to start the board.</p>
          </div>
        )}
      </div>
    </div>
  )
}
