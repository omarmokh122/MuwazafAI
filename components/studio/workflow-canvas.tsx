'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Bot, CircleDot, FileText, Wrench, Flag, Globe, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { StudioEdge, StudioNode, StudioNodeKind } from '@/lib/studio/types'

const NODE_W = 216
const NODE_H = 96
const CANVAS_W = 2400
const CANVAS_H = 1200

const KIND_STYLES: Record<
  StudioNodeKind,
  { icon: typeof Bot; chip: string; accent: string; label: string }
> = {
  input: { icon: CircleDot, chip: 'bg-[#e8f0fb] text-[#1d4f91]', accent: '#1d4f91', label: 'Input' },
  agent: { icon: Bot, chip: 'bg-[#f0eafc] text-[#5b2d91]', accent: '#5b2d91', label: 'Agent' },
  tool: { icon: Wrench, chip: 'bg-[#fdf1e4] text-[#8a4b0f]', accent: '#8a4b0f', label: 'Tool' },
  http: { icon: Globe, chip: 'bg-[#e2f2f4] text-[#0f5c66]', accent: '#0f5c66', label: 'API' },
  note: { icon: FileText, chip: 'bg-[#e9f6ef] text-[#1d6b45]', accent: '#1d6b45', label: 'Note' },
  output: { icon: Flag, chip: 'bg-[#fdecec] text-[#8f1d1d]', accent: '#8f1d1d', label: 'Output' },
}

function preview(node: StudioNode): string {
  if (node.kind === 'tool') return node.config.toolId || 'No tool selected'
  if (node.kind === 'http') {
    const method = (node.config.method ?? 'GET').toUpperCase()
    return node.config.url ? `${method} ${node.config.url}` : 'No API URL configured'
  }
  if (node.kind === 'note') return node.config.body || 'Empty note'
  if (node.kind === 'output') return node.config.prompt || 'Final text from the agent'
  return node.config.prompt || 'No instructions yet'
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function edgePath(from: StudioNode, to: StudioNode): string {
  const x1 = from.x + NODE_W
  const y1 = from.y + NODE_H / 2
  const x2 = to.x
  const y2 = to.y + NODE_H / 2
  const curve = Math.max(60, Math.abs(x2 - x1) / 2)
  return `M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`
}

export function WorkflowCanvas({
  nodes,
  edges,
  selectedId,
  onSelect,
  onMove,
  onConnect,
  onDeleteEdge,
}: {
  nodes: StudioNode[]
  edges: StudioEdge[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
  onConnect: (from: string, to: string) => void
  onDeleteEdge: (id: string) => void
}) {
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLinkFrom(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const nodeMap = new Map(nodes.map((node) => [node.id, node]))

  const startDrag = (event: ReactPointerEvent, node: StudioNode) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement
    if (target.closest('button')) return
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    drag.current = { id: node.id, sx: event.clientX, sy: event.clientY, ox: node.x, oy: node.y }
    onSelect(node.id)
  }

  const handleMove = (event: ReactPointerEvent) => {
    const state = drag.current
    if (!state) return
    const x = clamp(state.ox + event.clientX - state.sx, 8, CANVAS_W - NODE_W - 8)
    const y = clamp(state.oy + event.clientY - state.sy, 8, CANVAS_H - NODE_H - 8)
    onMove(state.id, x, y)
  }

  const endDrag = () => {
    drag.current = null
  }

  return (
    <div
      className="relative h-full w-full overflow-auto rounded-[10px] bg-el-near-white shadow-el-inset-edge"
      onPointerMove={handleMove}
      onPointerUp={endDrag}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onSelect(null)
          setLinkFrom(null)
        }
      }}
    >
      {linkFrom && (
        <div className="sticky left-3 top-3 z-20 w-fit rounded-[6px] bg-el-black px-3 py-1.5 text-[12px] font-medium text-white shadow">
          Click the input dot of another node to connect. Press Esc to cancel.
        </div>
      )}

      <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H }}>
        <svg
          className="absolute inset-0"
          width={CANVAS_W}
          height={CANVAS_H}
          aria-hidden="true"
        >
          {edges.map((edge) => {
            const from = nodeMap.get(edge.from)
            const to = nodeMap.get(edge.to)
            if (!from || !to) return null
            const path = edgePath(from, to)
            return (
              <g key={edge.id}>
                <path d={path} fill="none" stroke="#b8b2a9" strokeWidth={2} />
                <path
                  d={path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className="pointer-events-auto cursor-pointer"
                  onClick={(event) => {
                    event.stopPropagation()
                    onDeleteEdge(edge.id)
                  }}
                >
                  <title>Remove connection</title>
                </path>
              </g>
            )
          })}
        </svg>

        {nodes.map((node) => {
          const style = KIND_STYLES[node.kind]
          const Icon = style.icon
          const isSelected = node.id === selectedId
          return (
            <div
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${style.label} node: ${node.title}`}
              onPointerDown={(event) => startDrag(event, node)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onSelect(node.id)
              }}
              className={cn(
                'absolute select-none rounded-[10px] border bg-el-white shadow-el-card transition-shadow',
                isSelected
                  ? 'border-el-black ring-2 ring-el-black/10'
                  : 'border-el-border-light hover:border-el-warm-gray/60'
              )}
              style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H }}
            >
              <div className="flex items-center gap-2 px-3 pt-2.5">
                <span
                  className={cn(
                    'flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                    style.chip
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {style.label}
                </span>
                {node.config.attach && (
                  <span className="text-[10px] font-medium text-el-warm-gray">attached</span>
                )}
              </div>
              <p className="truncate px-3 pt-1 text-[13px] font-medium text-el-black">{node.title}</p>
              <p className="line-clamp-2 px-3 pt-0.5 text-[11px] leading-snug text-el-warm-gray">
                {preview(node)}
              </p>

              {node.kind !== 'input' && (
                <button
                  type="button"
                  aria-label={`Connect into ${node.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (linkFrom && linkFrom !== node.id) {
                      onConnect(linkFrom, node.id)
                      setLinkFrom(null)
                    }
                  }}
                  className={cn(
                    'absolute -left-[7px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 bg-white transition-colors',
                    linkFrom && linkFrom !== node.id
                      ? 'animate-pulse border-[#1d6b45]'
                      : 'border-el-warm-gray hover:border-el-black'
                  )}
                >
                  <title>Input</title>
                </button>
              )}
              {node.kind !== 'output' && (
                <button
                  type="button"
                  aria-label={`Start connection from ${node.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    setLinkFrom(node.id === linkFrom ? null : node.id)
                  }}
                  className={cn(
                    'absolute -right-[7px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 bg-white transition-colors',
                    node.id === linkFrom
                      ? 'border-[#8a4b0f] bg-[#8a4b0f]'
                      : 'border-el-warm-gray hover:border-el-black'
                  )}
                >
                  <title>Output</title>
                </button>
              )}
            </div>
          )
        })}

        {!nodes.length && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[13px] text-el-warm-gray">
              Add your first node from the palette on the left.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export function CanvasLegend() {
  return (
    <div className="flex items-center gap-3 text-[11px] text-el-warm-gray">
      <span className="inline-flex items-center gap-1">
        <X className="h-3 w-3" /> click a line to remove it
      </span>
      <span>click an output dot, then another node&apos;s input dot, to connect</span>
    </div>
  )
}
