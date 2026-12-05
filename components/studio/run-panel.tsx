'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CircleStop, Play, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { ModelOverride } from '@/lib/studio/models'
import type { RunEvent, StudioWorkflow } from '@/lib/studio/types'
import { streamRun, type StudioCatalog } from '@/lib/studio/client'

const EVENT_STYLES: Record<RunEvent['type'], { label: string; className: string }> = {
  run_started: { label: 'start', className: 'bg-[#e8f0fb] text-[#1d4f91]' },
  node_started: { label: 'node', className: 'bg-el-near-white text-el-dark-gray' },
  node_completed: { label: 'done', className: 'bg-[#e9f6ef] text-[#1d6b45]' },
  node_skipped: { label: 'skip', className: 'bg-[#fdf1e4] text-[#8a4b0f]' },
  model_request: { label: 'model →', className: 'bg-[#f0eafc] text-[#5b2d91]' },
  model_response: { label: '← model', className: 'bg-[#f0eafc] text-[#5b2d91]' },
  tool_call: { label: 'tool →', className: 'bg-[#fdf1e4] text-[#8a4b0f]' },
  tool_result: { label: '← tool', className: 'bg-[#fdf1e4] text-[#8a4b0f]' },
  run_completed: { label: 'complete', className: 'bg-[#e9f6ef] text-[#1d6b45]' },
  run_failed: { label: 'failed', className: 'bg-[#fdecec] text-[#8f1d1d]' },
}

export function RunPanel({
  workflow,
  catalog,
  endpoint = '/api/studio/runs',
  historyHref = '/studio/runs',
  description = 'Streams every node, model call, and tool result. The last 20 runs are kept in history.',
  note,
}: {
  workflow: StudioWorkflow
  catalog: StudioCatalog
  endpoint?: string
  historyHref?: string | null
  description?: string
  note?: string
}) {
  const [input, setInput] = useState('')
  const [modelId, setModelId] = useState(workflow.modelId)
  const [baseUrl, setBaseUrl] = useState('')
  const [modelName, setModelName] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [temperature, setTemperature] = useState('')
  const [events, setEvents] = useState<RunEvent[]>([])
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const traceRef = useRef<HTMLDivElement | null>(null)

  const preset = useMemo(
    () => catalog.presets.find((item) => item.id === modelId) ?? catalog.presets[0],
    [catalog.presets, modelId]
  )

  const needsEndpoint = preset?.provider === 'openai'
  const needsKey = preset?.id === 'custom'
  const isCustom = preset?.id === 'custom'

  const buildOverride = (): ModelOverride | undefined => {
    if (!preset) return undefined
    const parsedTemp = temperature.trim() ? Number(temperature) : undefined
    if (preset.provider === 'gemini') {
      return Number.isFinite(parsedTemp) ? { temperature: parsedTemp } : undefined
    }
    const override: ModelOverride = {
      provider: 'openai',
      model: (modelName.trim() || preset.model || '').trim() || undefined,
      baseUrl: (baseUrl.trim() || preset.baseUrl || '').trim() || undefined,
      apiKey: apiKey.trim() || undefined,
    }
    if (Number.isFinite(parsedTemp)) override.temperature = parsedTemp
    return override
  }

  const run = async () => {
    if (!input.trim()) {
      setError('Describe the task or paste the material this workflow should work on.')
      return
    }
    setRunning(true)
    setEvents([])
    setOutput('')
    setError('')
    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamRun(
        { workflow, input: input.trim(), model: buildOverride() },
        (event) => {
          setEvents((previous) => [...previous, event])
          if (event.type === 'run_completed') setOutput(event.detail ?? '')
          if (event.type === 'run_failed') setError(event.message ?? 'The run failed.')
          const node = traceRef.current
          if (node) node.scrollTop = node.scrollHeight
        },
        controller.signal,
        endpoint
      )
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(caught instanceof Error ? caught.message : 'The run failed.')
      }
    } finally {
      setRunning(false)
      abortRef.current = null
    }
  }

  return (
    <div className="rounded-[10px] bg-el-white shadow-el-card">
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <div>
          <p className="text-[15px] font-medium text-el-black">Test run</p>
          <p className="text-[12px] text-el-warm-gray">{description}</p>
        </div>
        {historyHref ? (
          <Link href={historyHref} className="text-[12px] font-medium text-el-dark-gray underline-offset-4 hover:underline">
            Run history
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-3">
          {note ? (
            <p className="rounded-[6px] bg-el-near-white px-3 py-2 text-[11px] leading-relaxed text-el-warm-gray">
              {note}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="run-model">Model</Label>
              <select
                id="run-model"
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-[13px]"
                value={modelId}
                onChange={(event) => setModelId(event.target.value)}
              >
                {catalog.presets.map((item) => (
                  <option key={item.id} value={item.id} disabled={!item.available}>
                    {item.label}
                    {item.available ? '' : ' — unavailable'}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="run-temp">Temperature</Label>
              <Input
                id="run-temp"
                inputMode="decimal"
                placeholder="model default"
                value={temperature}
                onChange={(event) => setTemperature(event.target.value)}
              />
            </div>
          </div>

          {needsEndpoint && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="run-model-name">Model id</Label>
                <Input
                  id="run-model-name"
                  placeholder={preset?.model || 'qwen2.5:7b'}
                  value={modelName}
                  onChange={(event) => setModelName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="run-base-url">Base URL</Label>
                <Input
                  id="run-base-url"
                  placeholder={preset?.baseUrl || catalog.localBaseUrl}
                  value={baseUrl}
                  onChange={(event) => setBaseUrl(event.target.value)}
                />
              </div>
              {needsKey && (
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="run-api-key">API key (per run, never stored)</Label>
                  <Input
                    id="run-api-key"
                    type="password"
                    autoComplete="off"
                    value={apiKey}
                    onChange={(event) => setApiKey(event.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          {preset?.note && (
            <p className="rounded-[6px] bg-el-near-white px-3 py-2 text-[11px] leading-relaxed text-el-warm-gray">
              {preset.note}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="run-input">Run input</Label>
            <Textarea
              id="run-input"
              rows={8}
              maxLength={20000}
              placeholder="Paste the job description, the applicant profile, or the skill goal…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={run} disabled={running} className="rounded-[6px] bg-el-black text-white hover:bg-el-dark-gray">
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {running ? 'Running…' : 'Run workflow'}
            </Button>
            {running && (
              <Button
                variant="outline"
                className="rounded-[6px]"
                onClick={() => abortRef.current?.abort()}
              >
                <CircleStop className="h-4 w-4" />
                Stop
              </Button>
            )}
            {isCustom && (
              <span className="text-[11px] text-el-warm-gray">Custom endpoint runs are not saved.</span>
            )}
          </div>
          {error && (
            <p role="alert" className="rounded-[6px] bg-[#fdecec] px-3 py-2 text-[12px] text-[#8f1d1d]">
              {error}
            </p>
          )}
        </div>

        <div className="flex min-h-[320px] flex-col rounded-[8px] bg-el-near-white shadow-el-inset-edge">
          <div className="flex items-center justify-between px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-el-warm-gray">
            <span>Live trace</span>
            <span>{events.length} events</span>
          </div>
          <div ref={traceRef} className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
            {!events.length && (
              <p className="px-1 pt-4 text-[12px] text-el-warm-gray">
                Run the workflow to watch node execution, tool calls, and model responses here.
              </p>
            )}
            {events.map((event) => {
              const style = EVENT_STYLES[event.type]
              return (
                <div key={`${event.seq}-${event.at}`} className="rounded-[6px] bg-el-white px-2.5 py-2 shadow-el-inset-edge">
                  <div className="flex items-center gap-2">
                    <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold', style.className)}>
                      {style.label}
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
                      <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-[4px] bg-el-near-white p-2 text-[10px] leading-snug text-el-dark-gray">
                        {event.detail}
                      </pre>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
          {output && (
            <div className="border-t border-el-border-light p-3">
              <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-el-warm-gray">Output</p>
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-[6px] bg-el-white p-3 text-[12px] leading-relaxed text-el-black shadow-el-inset-edge">
                {output}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
