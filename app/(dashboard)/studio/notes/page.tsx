'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Plus, Trash2, Unlink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { StudioNav } from '@/components/studio/studio-nav'
import { NotesCanvas } from '@/components/studio/notes-canvas'
import type { StudioCanvas, StudioEdge, StudioNote } from '@/lib/studio/types'
import { loadCanvas, saveCanvas } from '@/lib/studio/client'
import { cn } from '@/lib/utils'

const COLORS: Array<{ id: string; label: string; swatch: string }> = [
  { id: 'amber', label: 'Amber', swatch: '#fdf1e4' },
  { id: 'cyan', label: 'Blue', swatch: '#e8f0fb' },
  { id: 'emerald', label: 'Green', swatch: '#e9f6ef' },
  { id: 'rose', label: 'Rose', swatch: '#fdecec' },
  { id: 'violet', label: 'Violet', swatch: '#f0eafc' },
  { id: 'plain', label: 'Plain', swatch: '#ffffff' },
]

function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

export default function StudioNotesPage() {
  const [canvas, setCanvas] = useState<StudioCanvas>({ notes: [], links: [] })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const hydrated = useRef(false)
  const skipSave = useRef(true)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    loadCanvas()
      .then((next) => {
        if (cancelled) return
        setCanvas(next)
        hydrated.current = true
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load the notes board.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaveState('saving')
    saveTimer.current = setTimeout(() => {
      saveCanvas(canvas)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'))
    }, 700)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [canvas])

  const selected = useMemo(
    () => canvas.notes.find((note) => note.id === selectedId) ?? null,
    [canvas.notes, selectedId]
  )
  const noteMap = useMemo(() => new Map(canvas.notes.map((note) => [note.id, note])), [canvas.notes])

  const addNote = () => {
    const count = canvas.notes.length
    if (count >= 120) {
      setError('The board is full (120 notes). Remove a note to add another.')
      return
    }
    const note: StudioNote = {
      id: newId('note'),
      text: '',
      x: 48 + (count % 5) * 36,
      y: 72 + Math.floor(count / 5) * 36,
      color: COLORS[count % 2].id,
    }
    setCanvas((previous) => ({ ...previous, notes: [...previous.notes, note] }))
    setSelectedId(note.id)
  }

  const moveNote = useCallback((id: string, x: number, y: number) => {
    setCanvas((previous) => ({
      ...previous,
      notes: previous.notes.map((note) => (note.id === id ? { ...note, x, y } : note)),
    }))
  }, [])

  const toggleLink = useCallback((from: string, to: string) => {
    setCanvas((previous) => {
      const existing = previous.links.find(
        (link) =>
          (link.from === from && link.to === to) || (link.from === to && link.to === from)
      )
      if (existing) {
        return { ...previous, links: previous.links.filter((link) => link.id !== existing.id) }
      }
      if (previous.links.length >= 240) return previous
      const link: StudioEdge = { id: newId('link'), from, to }
      return { ...previous, links: [...previous.links, link] }
    })
  }, [])

  const updateSelected = (patch: Partial<Pick<StudioNote, 'text' | 'color'>>) => {
    if (!selectedId) return
    setCanvas((previous) => ({
      ...previous,
      notes: previous.notes.map((note) =>
        note.id === selectedId ? { ...note, ...patch } : note
      ),
    }))
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setCanvas((previous) => ({
      notes: previous.notes.filter((note) => note.id !== selectedId),
      links: previous.links.filter(
        (link) => link.from !== selectedId && link.to !== selectedId
      ),
    }))
    setSelectedId(null)
  }

  const saveLabel =
    saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'All changes saved' : saveState === 'error' ? 'Save failed' : ''

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-tight text-el-black">Notes board</h1>
          <p className="text-[13px] text-el-warm-gray">
            Connect ideas, research, and interview notes into a working graph.
          </p>
        </div>
        <StudioNav />
      </div>

      {error && (
        <p role="alert" className="rounded-[8px] bg-[#fdecec] px-4 py-3 text-[13px] text-[#8f1d1d]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-[10px] bg-el-white px-4 py-3 shadow-el-card">
        <Button
          className="rounded-[6px] bg-el-black text-white hover:bg-el-dark-gray"
          onClick={addNote}
        >
          <Plus className="h-4 w-4" />
          New note
        </Button>
        <span className="text-[12px] text-el-warm-gray">
          {canvas.notes.length} notes · {canvas.links.length} links
        </span>
        <span
          className={cn(
            'ml-auto text-[11px]',
            saveState === 'error' ? 'text-[#8f1d1d]' : 'text-el-warm-gray'
          )}
        >
          {saveLabel}
        </span>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center text-[13px] text-el-warm-gray">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading your notes…
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="min-w-0 flex-1 overflow-hidden rounded-[10px] shadow-el-card" style={{ height: 560 }}>
            <NotesCanvas
              canvas={canvas}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onMove={moveNote}
              onToggleLink={toggleLink}
            />
          </div>

          <aside className="w-full shrink-0 space-y-3 lg:w-80" aria-label="Note inspector">
            <div className="space-y-3 rounded-[10px] bg-el-white p-5 shadow-el-card">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-medium text-el-black">
                  {selected ? 'Edit note' : 'Nothing selected'}
                </p>
                {selected && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete note"
                    className="text-el-warm-gray hover:text-red-700"
                    onClick={deleteSelected}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {selected ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="note-text">Text</Label>
                    <Textarea
                      id="note-text"
                      rows={7}
                      maxLength={4000}
                      value={selected.text}
                      onChange={(event) => updateSelected({ text: event.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Color</Label>
                    <div className="flex flex-wrap gap-2">
                      {COLORS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          aria-label={color.label}
                          aria-pressed={selected.color === color.id}
                          onClick={() => updateSelected({ color: color.id })}
                          className={cn(
                            'h-7 w-7 rounded-full border transition-transform',
                            selected.color === color.id
                              ? 'border-el-black ring-2 ring-el-black/10'
                              : 'border-el-border-light hover:scale-105'
                          )}
                          style={{ backgroundColor: color.swatch }}
                        />
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[12px] leading-relaxed text-el-warm-gray">
                  Select a note on the board to edit its text and color. Select it again to start a
                  link, then click another note.
                </p>
              )}
            </div>

            <div className="rounded-[10px] bg-el-white p-5 shadow-el-card">
              <p className="text-[13px] font-medium text-el-black">Links</p>
              {canvas.links.length === 0 ? (
                <p className="mt-1 text-[12px] text-el-warm-gray">No links yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {canvas.links.map((link) => {
                    const from = noteMap.get(link.from)
                    const to = noteMap.get(link.to)
                    return (
                      <li
                        key={link.id}
                        className="flex items-center gap-2 rounded-[6px] bg-el-near-white px-2 py-1.5 text-[11px] text-el-dark-gray"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          {from?.text.slice(0, 24) || 'note'} → {to?.text.slice(0, 24) || 'note'}
                        </span>
                        <button
                          type="button"
                          aria-label="Remove link"
                          className="text-el-warm-gray hover:text-red-700"
                          onClick={() => toggleLink(link.from, link.to)}
                        >
                          <Unlink className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
