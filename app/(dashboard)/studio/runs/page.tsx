'use client'

import { useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StudioNav } from '@/components/studio/studio-nav'
import type { RunEvent, StudioRun, StudioRunSummary } from '@/lib/studio/types'
import { loadRun, loadRuns } from '@/lib/studio/client'
import { cn } from '@/lib/utils'

const EVENT_STYLES: Record<RunEvent['type'], string> = {
  run_started: 'bg-[#e8f0fb] text-[#1d4f91]',
  node_started: 'bg-el-near-white text-el-dark-gray',
  node_completed: 'bg-[#e9f6ef] text-[#1d6b45]',
  node_skipped: 'bg-[#fdf1e4] text-[#8a4b0f]',
  model_request: 'bg-[#f0eafc] text-[#5b2d91]',
  model_response: 'bg-[#f0eafc] text-[#5b2d91]',
  tool_call: 'bg-[#fdf1e4] text-[#8a4b0f]',
  tool_result: 'bg-[#fdf1e4] text-[#8a4b0f]',
  run_completed: 'bg-[#e9f6ef] text-[#1d6b45]',
  run_failed: 'bg-[#fdecec] text-[#8f1d1d]',
}

function statusChip(status: StudioRunSummary['status']) {
  if (status === 'completed') return 'bg-[#e9f6ef] text-[#1d6b45]'
  if (status === 'failed') return 'bg-[#fdecec] text-[#8f1d1d]'
  return 'bg-[#fdf1e4] text-[#8a4b0f]'
}

function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export default function StudioRunsPage() {
  const [runs, setRuns] = useState<StudioRunSummary[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [run, setRun] = useState<StudioRun | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingRun, setLoadingRun] = useState(false)
  const [error, setError] = useState('')

  const refresh = async () => {
    try {
      setError('')
      const next = await loadRuns()
      setRuns(next)
      const target =
        selectedId && next.some((item) => item.id === selectedId) ? selectedId : next[0]?.id ?? null
      if (target !== selectedId) {
        setRun(null)
        setLoadingRun(Boolean(target))
      }
      setSelectedId(target)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load run history.')
    }
  }

  useEffect(() => {
    let cancelled = false
    loadRuns()
      .then((next) => {
        if (cancelled) return
        const target = next[0]?.id ?? null
        setRuns(next)
        setLoadingRun(Boolean(target))
        setSelectedId(target)
        setLoading(false)
      })
      .catch((caught) => {
        if (cancelled) return
        setError(caught instanceof Error ? caught.message : 'Could not load run history.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false
    loadRun(selectedId)
      .then((detail) => {
        if (!cancelled) setRun(detail)
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load the run.')
      })
      .finally(() => {
        if (!cancelled) setLoadingRun(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedId])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-tight text-el-black">Run history</h1>
          <p className="text-[13px] text-el-warm-gray">
            Every Studio run with its full trace — nodes, model calls, and tool results.
          </p>
        </div>
        <StudioNav />
      </div>

      {error && (
        <p role="alert" className="rounded-[8px] bg-[#fdecec] px-4 py-3 text-[13px] text-[#8f1d1d]">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center text-[13px] text-el-warm-gray">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading runs…
        </div>
      ) : runs.length === 0 ? (
        <div className="rounded-[10px] bg-el-white p-8 text-center shadow-el-card">
          <p className="text-[14px] font-medium text-el-black">No runs yet</p>
          <p className="mt-1 text-[12px] text-el-warm-gray">
            Open a workflow in the studio and use “Test run” to create the first trace.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="w-full shrink-0 space-y-1.5 lg:w-80">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-el-warm-gray">
                Last {runs.length} runs
              </span>
              <Button variant="ghost" size="sm" onClick={() => refresh()}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
            </div>
            <ul className="space-y-1.5">
              {runs.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.id === selectedId) return
                      setRun(null)
                      setLoadingRun(true)
                      setSelectedId(item.id)
                    }}
                    className={cn(
                      'w-full rounded-[8px] border px-3 py-2.5 text-left transition-colors',
                      item.id === selectedId
                        ? 'border-el-black bg-el-white shadow-el-card'
                        : 'border-el-border-light bg-el-white/60 hover:bg-el-white'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                          statusChip(item.status)
                        )}
                      >
                        {item.status}
                      </span>
                      <span className="truncate text-[12px] font-medium text-el-black">
                        {item.workflowName}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-el-warm-gray">
                      {item.modelLabel} · {formatTime(item.startedAt)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 flex-1 rounded-[10px] bg-el-white p-5 shadow-el-card">
            {loadingRun ? (
              <div className="flex h-64 items-center justify-center text-[13px] text-el-warm-gray">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading trace…
              </div>
            ) : !run ? (
              <p className="text-[13px] text-el-warm-gray">Select a run to inspect its trace.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase',
                      statusChip(run.status)
                    )}
                  >
                    {run.status}
                  </span>
                  <p className="text-[15px] font-medium text-el-black">{run.workflowName}</p>
                  <span className="text-[11px] text-el-warm-gray">
                    {run.modelLabel} · {formatTime(run.startedAt)}
                    {run.finishedAt ? ` → ${formatTime(run.finishedAt)}` : ''}
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-el-warm-gray">
                      Input
                    </p>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-[6px] bg-el-near-white p-3 text-[11px] leading-relaxed text-el-dark-gray">
                      {run.input}
                    </pre>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-el-warm-gray">
                      Output
                    </p>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-[6px] bg-el-near-white p-3 text-[11px] leading-relaxed text-el-black">
                      {run.output || '—'}
                    </pre>
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-el-warm-gray">
                    Trace ({run.events.length} events)
                  </p>
                  <ol className="space-y-1.5">
                    {run.events.map((event) => (
                      <li
                        key={`${event.seq}-${event.at}`}
                        className="rounded-[6px] bg-el-near-white px-2.5 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 shrink-0 text-[10px] font-mono text-el-warm-gray">
                            {event.seq}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                              EVENT_STYLES[event.type]
                            )}
                          >
                            {event.type.replaceAll('_', ' ')}
                          </span>
                          <span className="truncate text-[12px] font-medium text-el-black">
                            {event.nodeTitle ? `${event.nodeTitle} — ` : ''}
                            {event.message ?? ''}
                          </span>
                          {typeof event.durationMs === 'number' && (
                            <span className="ml-auto shrink-0 text-[10px] text-el-warm-gray">
                              {(event.durationMs / 1000).toFixed(2)}s
                            </span>
                          )}
                        </div>
                        {event.detail && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[10px] font-medium text-el-warm-gray">
                              detail
                            </summary>
                            <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-[4px] bg-el-white p-2 text-[10px] leading-snug text-el-dark-gray">
                              {event.detail}
                            </pre>
                          </details>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
