import {
  agentConfigUpdateSchema,
  DEFAULT_INTERVIEW_AGENT,
  type AgentConfig,
} from './types'

const AGENT_KEY = 'muwaazaf:agents:v1:interview-avatar'
const AVATAR_START_KEY = 'muwaazaf:agents:stats:avatar:starts'
const AVATAR_TURN_KEY = 'muwaazaf:agents:stats:avatar:turns'
const REDIS_TIMEOUT_MS = 2_000

const globalStore = globalThis as typeof globalThis & {
  __muwaazafAgentStore?: Map<string, string>
}
const memory: Map<string, string> = (globalStore.__muwaazafAgentStore ??= new Map())

function cleanEnvValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  const unquoted = trimmed.replace(/^(['"])([\s\S]*)\1$/, '$2').trim()
  return unquoted || undefined
}

function readRedisConfig(): { url: string; token: string } | null {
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

function normalize(stored: unknown): AgentConfig | null {
  if (!stored || typeof stored !== 'object') return null
  const value = stored as Partial<AgentConfig>
  if (value.id !== 'interview-avatar') return null
  if (
    typeof value.name !== 'string' ||
    typeof value.tagline !== 'string' ||
    typeof value.persona !== 'string' ||
    typeof value.enabled !== 'boolean' ||
    (value.language !== 'en' && value.language !== 'ar') ||
    typeof value.voiceRate !== 'number' ||
    typeof value.maxTurns !== 'number'
  ) {
    return null
  }
  return {
    id: 'interview-avatar',
    name: value.name.slice(0, 80),
    tagline: value.tagline.slice(0, 160),
    enabled: value.enabled,
    persona: value.persona.slice(0, 4000),
    language: value.language,
    voiceRate: Math.min(1.4, Math.max(0.6, value.voiceRate)),
    maxTurns: Math.min(10, Math.max(3, Math.round(value.maxTurns))),
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : DEFAULT_INTERVIEW_AGENT.updatedAt,
  }
}

export async function loadAgentConfig(): Promise<AgentConfig> {
  const remote = await redisCommand(['GET', AGENT_KEY])
  if (typeof remote === 'string') {
    try {
      const parsed = normalize(JSON.parse(remote))
      if (parsed) return parsed
    } catch {
      // Fall through to defaults.
    }
  }

  if (!readRedisConfig()) {
    const cached = memory.get(AGENT_KEY)
    if (cached) {
      try {
        const parsed = normalize(JSON.parse(cached))
        if (parsed) return parsed
      } catch {
        // Ignore corrupt cache.
      }
    }
  }

  return DEFAULT_INTERVIEW_AGENT
}

export async function saveAgentConfig(input: unknown): Promise<AgentConfig> {
  const parsed = agentConfigUpdateSchema.parse(input)
  const next: AgentConfig = {
    id: 'interview-avatar',
    ...parsed,
    updatedAt: new Date().toISOString(),
  }

  const serialized = JSON.stringify(next)
  const remote = await redisCommand(['SET', AGENT_KEY, serialized])
  if (remote !== 'OK') {
    if (readRedisConfig()) {
      throw new Error('Could not persist the agent configuration.')
    }
    memory.set(AGENT_KEY, serialized)
  }

  return next
}

export type AvatarStats = { starts: number; turns: number }

export async function bumpAvatarStats(kind: 'start' | 'turn'): Promise<void> {
  const key = kind === 'start' ? AVATAR_START_KEY : AVATAR_TURN_KEY
  const incremented = await redisCommand(['INCR', key])
  if (incremented !== undefined) return
  if (readRedisConfig()) return
  memory.set(key, String(Number(memory.get(key) ?? '0') + 1))
}

export async function readAvatarStats(): Promise<AvatarStats> {
  const [starts, turns] = await Promise.all([
    redisCommand(['GET', AVATAR_START_KEY]),
    redisCommand(['GET', AVATAR_TURN_KEY]),
  ])

  const remoteStarts = typeof starts === 'string' ? Number(starts) : Number.NaN
  if (Number.isFinite(remoteStarts)) {
    const remoteTurns = typeof turns === 'string' ? Number(turns) : 0
    return {
      starts: remoteStarts,
      turns: Number.isFinite(remoteTurns) ? remoteTurns : 0,
    }
  }

  return {
    starts: Number(memory.get(AVATAR_START_KEY) ?? '0') || 0,
    turns: Number(memory.get(AVATAR_TURN_KEY) ?? '0') || 0,
  }
}
