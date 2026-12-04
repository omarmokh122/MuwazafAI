const REDIS_TIMEOUT_MS = 2_000

const globalStore = globalThis as typeof globalThis & {
  __muwaazafKvStore?: Map<string, string>
}
const memory: Map<string, string> = (globalStore.__muwaazafKvStore ??= new Map())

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

export function isKvConfigured(): boolean {
  return readRedisConfig() !== null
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

export async function kvGet(key: string): Promise<string | undefined> {
  const remote = await redisCommand(['GET', key])
  if (typeof remote === 'string') return remote
  if (readRedisConfig()) return undefined
  return memory.get(key)
}

export async function kvSet(key: string, value: string, ttlSeconds?: number): Promise<boolean> {
  const command = ttlSeconds ? ['SET', key, value, 'EX', ttlSeconds] : ['SET', key, value]
  const remote = await redisCommand(command)
  if (remote === 'OK') return true
  if (readRedisConfig()) return false
  memory.set(key, value)
  return true
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await kvGet(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export async function kvSetJson(
  key: string,
  value: unknown,
  ttlSeconds?: number
): Promise<boolean> {
  return kvSet(key, JSON.stringify(value), ttlSeconds)
}

export async function kvPrependJsonList<T>(
  key: string,
  entry: T,
  maxItems: number,
  ttlSeconds?: number
): Promise<void> {
  const current = await kvGetJson<T[]>(key)
  const list = Array.isArray(current) ? current : []
  await kvSetJson(key, [entry, ...list].slice(0, maxItems), ttlSeconds)
}
