export type ModelProvider = 'gemini' | 'openai'

export type ModelOverride = {
  provider?: ModelProvider
  model?: string
  baseUrl?: string
  apiKey?: string
  temperature?: number
}

export type ModelPreset = {
  id: string
  label: string
  provider: ModelProvider
  model: string
  baseUrl?: string
  description: string
  note?: string
  requiresKey: boolean
  available: boolean
}

export type ResolvedModel = {
  id: string
  label: string
  provider: ModelProvider
  model: string
  baseUrl?: string
  apiKey?: string
  temperature: number
}

const BLOCKED_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
  'metadata',
  'instance-data',
])

export const MODEL_PRESETS: ModelPreset[] = [
  {
    id: 'gemini-flash',
    label: 'Gemini 2.5 Flash',
    provider: 'gemini',
    model: 'gemini-2.5-flash',
    description: 'Fast hosted model on the Muwaazaf server key. Best default for live studio runs.',
    requiresKey: false,
    available: Boolean(process.env.GEMINI_API_KEY),
  },
  {
    id: 'gemini-pro',
    label: 'Gemini 2.5 Pro',
    provider: 'gemini',
    model: 'gemini-2.5-pro',
    description: 'Deeper reasoning for screening and coaching where quality beats speed.',
    requiresKey: false,
    available: Boolean(process.env.GEMINI_API_KEY),
  },
  {
    id: 'qwen-local',
    label: 'Qwen · Ollama (local)',
    provider: 'openai',
    model: 'qwen2.5:7b',
    baseUrl: 'http://127.0.0.1:11434/v1',
    description: 'Runs on your own machine through Ollama. Nothing leaves the device.',
    note: 'Reachable only when the app runs locally (npm run dev). Model name must match /v1/models exactly.',
    requiresKey: false,
    available: true,
  },
  {
    id: 'lmstudio-local',
    label: 'Qwen · LM Studio (local)',
    provider: 'openai',
    model: 'qwen2.5-7b-instruct',
    baseUrl: 'http://127.0.0.1:1234/v1',
    description: 'LM Studio OpenAI-compatible server with a local Qwen model loaded.',
    note: 'Start the LM Studio local server and load the exact model id before running.',
    requiresKey: false,
    available: true,
  },
  {
    id: 'custom',
    label: 'Custom endpoint',
    provider: 'openai',
    model: '',
    description: 'Any OpenAI-compatible API. Enter the base URL, model id, and key per run.',
    requiresKey: true,
    available: true,
  },
]

function isBlockedHost(host: string): boolean {
  if (BLOCKED_HOSTS.has(host)) return true

  if (host.includes(':')) {
    return host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')
  }

  const parts = host.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false
  }
  const [first, second] = parts
  if (first === 0 || first === 10) return true
  if (first === 169 && second === 254) return true
  if (first === 172 && second >= 16 && second <= 31) return true
  if (first === 192 && second === 168) return true
  if (first === 100 && second >= 64 && second <= 127) return true
  return false
}

function assertSafeBaseUrl(value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('Model endpoint must be a valid http(s) URL.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Model endpoint must use http or https.')
  }
  if (url.username || url.password) {
    throw new Error('Model endpoint must not embed credentials.')
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (isBlockedHost(host)) {
    throw new Error('This model endpoint is not allowed.')
  }

  return `${url.origin}${url.pathname}`.replace(/\/+$/, '')
}

function clampTemperature(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback
  return Math.min(2, Math.max(0, value))
}

export function modelPresets(): ModelPreset[] {
  return MODEL_PRESETS.map((preset) => ({
    ...preset,
    available:
      preset.provider === 'gemini' ? Boolean(process.env.GEMINI_API_KEY) : preset.available,
  }))
}

export function resolveModel(modelId: string, override?: ModelOverride): ResolvedModel {
  const preset = MODEL_PRESETS.find((item) => item.id === modelId)
  if (!preset && modelId !== 'custom') {
    throw new Error('Choose a model before running this workflow.')
  }

  const provider = override?.provider ?? preset?.provider ?? 'openai'
  const model = (override?.model ?? preset?.model ?? '').trim()
  if (!model) {
    throw new Error('This model needs a model id (for example qwen2.5:7b).')
  }

  const temperature = clampTemperature(override?.temperature, 0.4)

  if (provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error('Gemini is not configured on this deployment. Use a local model instead.')
    }
    return {
      id: preset?.id ?? 'gemini',
      label: preset?.label ?? 'Gemini',
      provider,
      model,
      apiKey,
      temperature,
    }
  }

  const baseUrl = assertSafeBaseUrl(
    override?.baseUrl?.trim() || preset?.baseUrl || 'http://127.0.0.1:11434/v1'
  )

  return {
    id: preset?.id ?? 'custom',
    label: preset?.label ?? `Custom · ${model}`,
    provider,
    model,
    baseUrl,
    apiKey: override?.apiKey?.trim() || undefined,
    temperature,
  }
}
