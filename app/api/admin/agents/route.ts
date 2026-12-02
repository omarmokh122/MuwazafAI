import { getAdminState } from '@/lib/auth/admin'
import { loadAgentConfig, saveAgentConfig } from '@/lib/agents/store'
import { agentConfigUpdateSchema } from '@/lib/agents/types'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'

export const runtime = 'nodejs'

async function requireAdmin(): Promise<Response | null> {
  const state = await getAdminState()
  if (!state.isAdmin) return apiError('Admin access required.', 403)
  return null
}

function storageMode(): 'upstash' | 'memory' {
  return process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? 'upstash'
    : 'memory'
}

export const GET = withGetGuard(
  { scope: 'admin:agents', limit: 60, windowMs: 60_000 },
  async () => {
    const denied = await requireAdmin()
    if (denied) return denied

    const config = await loadAgentConfig()
    return json({ agent: config, storage: storageMode() })
  }
)

export const PUT = withJsonGuard(
  {
    scope: 'admin:agents:update',
    schema: agentConfigUpdateSchema,
    limit: 20,
    windowMs: 60_000,
    maxBytes: 32 * 1024,
  },
  async (_request, data) => {
    const denied = await requireAdmin()
    if (denied) return denied

    const agent = await saveAgentConfig(data)
    return json({ agent, storage: storageMode() })
  }
)
