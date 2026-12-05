import type { ModelPreset, ModelOverride } from './models'
import type { StudioCanvas, StudioRun, StudioRunSummary, StudioToolInfo, StudioWorkflow } from './types'

export type StudioCatalog = {
  presets: ModelPreset[]
  tools: StudioToolInfo[]
  geminiConfigured: boolean
  localBaseUrl: string
}

async function readError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string }
    return payload.error || `Request failed (${response.status}).`
  } catch {
    return `Request failed (${response.status}).`
  }
}

export async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as T
}

async function putJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as T
}

export function loadCatalog(): Promise<StudioCatalog> {
  return getJson<StudioCatalog>('/api/studio/catalog')
}

export async function loadWorkflows(): Promise<StudioWorkflow[]> {
  const data = await getJson<{ workflows: StudioWorkflow[] }>('/api/studio/workflows')
  return data.workflows
}

export function saveWorkflows(workflows: StudioWorkflow[]): Promise<unknown> {
  return putJson('/api/studio/workflows', { workflows })
}

export function loadCanvas(): Promise<StudioCanvas> {
  return getJson<{ canvas: StudioCanvas }>('/api/studio/canvas').then((data) => data.canvas)
}

export function saveCanvas(canvas: StudioCanvas): Promise<unknown> {
  return putJson('/api/studio/canvas', { canvas })
}

export async function loadRuns(): Promise<StudioRunSummary[]> {
  const data = await getJson<{ runs: StudioRunSummary[] }>('/api/studio/runs')
  return data.runs
}

export async function loadRun(runId: string): Promise<StudioRun> {
  const data = await getJson<{ run: StudioRun }>(
    `/api/studio/runs?runId=${encodeURIComponent(runId)}`
  )
  return data.run
}

export type StreamRunPayload = {
  workflow: StudioWorkflow
  input: string
  model?: ModelOverride
}

export async function streamRun(
  payload: StreamRunPayload,
  onEvent: (event: import('./types').RunEvent) => void,
  signal?: AbortSignal,
  endpoint = '/api/studio/runs'
): Promise<void> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })

  if (!response.ok) throw new Error(await readError(response))
  if (!response.body) throw new Error('This browser cannot stream run traces.')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let boundary = buffer.indexOf('\n\n')
    while (boundary !== -1) {
      const chunk = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const line = chunk.split('\n').find((entry) => entry.startsWith('data: '))
      if (line) {
        try {
          onEvent(JSON.parse(line.slice(6)) as import('./types').RunEvent)
        } catch {
          // ignore malformed frames
        }
      }
      boundary = buffer.indexOf('\n\n')
    }
  }
}
