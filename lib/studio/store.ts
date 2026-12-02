import type { StudioCanvas, StudioRun, StudioWorkflow } from './types'

const KEY_PREFIX = 'muwaazaf:studio:v1'
const STATS_RUNS_KEY = 'muwaazaf:studio:stats:runs'
const STATS_FAILED_KEY = 'muwaazaf:studio:stats:failed'
const TTL_SECONDS = 60 * 60 * 24 * 30
const MAX_WORKFLOWS = 20
const MAX_RUNS = 20
const MAX_RUN_EVENTS = 140
const REDIS_TIMEOUT_MS = 2_000

type RedisConfig = { url: string; token: string }

const globalStore = globalThis as typeof globalThis & {
  __muwaazafStudioStore?: Map<string, string>
}
const memory: Map<string, string> = (globalStore.__muwaazafStudioStore ??= new Map())

function cleanEnvValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  const unquoted = trimmed.replace(/^(['"])([\s\S]*)\1$/, '$2').trim()
  return unquoted || undefined
}

function readRedisConfig(): RedisConfig | null {
  const rawUrl = cleanEnvValue(process.env.UPSTASH_REDIS_REST_URL)
  const token = cleanEnvValue(process.env.UPSTASH_REDIS_REST_TOKEN)
  if (!rawUrl || !token) return null
  const withProtocol = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
  return { url: withProtocol.replace(/\/+$/, ''), token }
}

async function redisCommand(args: Array<string | number>): Promise<unknown> {
  const config = readRedisConfig()
  if (!config) return undefined

  try {
    const response = await fetch(config.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!response.ok) return undefined
    const payload = (await response.json()) as { result?: unknown; error?: string }
    if (payload.error) return undefined
    return payload.result
  } catch {
    return undefined
  }
}

function scopeKey(userKey: string, name: string): string {
  const safeUser = userKey.replace(/[^a-zA-Z0-9_:-]/g, '_').slice(0, 80) || 'demo'
  return `${KEY_PREFIX}:${safeUser}:${name}`
}

async function getJson<T>(key: string): Promise<T | null> {
  const remote = await redisCommand(['GET', key])
  if (typeof remote === 'string') {
    try {
      return JSON.parse(remote) as T
    } catch {
      return null
    }
  }
  if (readRedisConfig()) return null

  const cached = memory.get(key)
  if (!cached) return null
  try {
    return JSON.parse(cached) as T
  } catch {
    return null
  }
}

async function setJson(key: string, value: unknown): Promise<void> {
  const serialized = JSON.stringify(value)
  const remote = await redisCommand(['SET', key, serialized, 'EX', TTL_SECONDS])
  if (remote === 'OK') return
  if (readRedisConfig()) return
  memory.set(key, serialized)
}

export function studioUserKey(context: { demo: boolean; userId?: string }): string {
  if (!context.userId || context.demo) return 'demo'
  return `u_${context.userId}`
}

export async function loadWorkflows(userKey: string): Promise<StudioWorkflow[]> {
  const workflows = await getJson<StudioWorkflow[]>(scopeKey(userKey, 'workflows'))
  return Array.isArray(workflows) ? workflows.slice(0, MAX_WORKFLOWS) : []
}

export async function saveWorkflows(userKey: string, workflows: StudioWorkflow[]): Promise<void> {
  await setJson(scopeKey(userKey, 'workflows'), workflows.slice(0, MAX_WORKFLOWS))
}

export async function loadCanvas(userKey: string): Promise<StudioCanvas> {
  const canvas = await getJson<StudioCanvas>(scopeKey(userKey, 'canvas'))
  if (!canvas || !Array.isArray(canvas.notes) || !Array.isArray(canvas.links)) {
    return { notes: [], links: [] }
  }
  return canvas
}

export async function saveCanvas(userKey: string, canvas: StudioCanvas): Promise<void> {
  await setJson(scopeKey(userKey, 'canvas'), canvas)
}

export async function loadRuns(userKey: string): Promise<StudioRun[]> {
  const runs = await getJson<StudioRun[]>(scopeKey(userKey, 'runs'))
  return Array.isArray(runs) ? runs.slice(0, MAX_RUNS) : []
}

export async function loadRun(userKey: string, id: string): Promise<StudioRun | null> {
  const runs = await loadRuns(userKey)
  return runs.find((run) => run.id === id) ?? null
}

function trimRun(run: StudioRun): StudioRun {
  return {
    ...run,
    input: run.input.slice(0, 20_000),
    output: run.output.slice(0, 30_000),
    events: run.events.slice(-MAX_RUN_EVENTS).map((event) => ({
      ...event,
      message: event.message?.slice(0, 2_000),
      detail: event.detail?.slice(0, 4_000),
    })),
  }
}

export async function appendRun(userKey: string, run: StudioRun): Promise<void> {
  const runs = await loadRuns(userKey)
  const next = [trimRun(run), ...runs.filter((item) => item.id !== run.id)].slice(0, MAX_RUNS)
  await setJson(scopeKey(userKey, 'runs'), next)
}

export type StudioRunStats = { runs: number; failed: number }

export async function bumpStudioRunStats(status: string): Promise<void> {
  const failed = status === 'failed'
  const incremented = await redisCommand(['INCR', STATS_RUNS_KEY])

  if (incremented !== undefined) {
    if (failed) await redisCommand(['INCR', STATS_FAILED_KEY])
    return
  }

  memory.set(STATS_RUNS_KEY, String(Number(memory.get(STATS_RUNS_KEY) ?? '0') + 1))
  if (failed) {
    memory.set(STATS_FAILED_KEY, String(Number(memory.get(STATS_FAILED_KEY) ?? '0') + 1))
  }
}

export async function readStudioRunStats(): Promise<StudioRunStats> {
  const [runs, failed] = await Promise.all([
    redisCommand(['GET', STATS_RUNS_KEY]),
    redisCommand(['GET', STATS_FAILED_KEY]),
  ])

  const remoteRuns = typeof runs === 'string' ? Number(runs) : Number.NaN
  if (Number.isFinite(remoteRuns)) {
    const remoteFailed = typeof failed === 'string' ? Number(failed) : 0
    return { runs: remoteRuns, failed: Number.isFinite(remoteFailed) ? remoteFailed : 0 }
  }

  return {
    runs: Number(memory.get(STATS_RUNS_KEY) ?? '0') || 0,
    failed: Number(memory.get(STATS_FAILED_KEY) ?? '0') || 0,
  }
}
