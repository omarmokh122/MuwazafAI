import { loadAgentConfig, readAvatarStats, type AvatarStats } from '@/lib/agents/store'
import type { AgentConfig } from '@/lib/agents/types'
import { readInterviewStats } from '@/lib/interviews/store'
import { readStudioRunStats } from '@/lib/studio/store'
import { createServiceClient, isServiceConfigured } from '@/lib/supabase/admin'

export type AdminUserSummary = {
  id: string
  email: string
  provider: string
  confirmed: boolean
  createdAt: string
}

export type AdminOverview = {
  agent: AgentConfig
  studio: { runs: number; failed: number }
  avatar: AvatarStats
  interviews: { total: number; average: number | null; last7: number } | null
  users: { total: number | null; recent: AdminUserSummary[] }
  services: {
    gemini: boolean
    upstash: boolean
    serviceRole: boolean
    elastic: boolean
  }
}

function providerOf(user: { app_metadata?: Record<string, unknown>; identities?: Array<{ provider?: string }> }) {
  const meta = user.app_metadata?.provider
  if (typeof meta === 'string' && meta) return meta
  return user.identities?.[0]?.provider || 'email'
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const [agent, studio, avatar, interviews] = await Promise.all([
    loadAgentConfig(),
    readStudioRunStats(),
    readAvatarStats(),
    readInterviewStats(),
  ])

  let total: number | null = null
  let recent: AdminUserSummary[] = []
  const service = createServiceClient()

  if (service) {
    try {
      const { data } = await service.auth.admin.listUsers({ page: 1, perPage: 6 })
      const users = data?.users ?? []
      const withTotal = data as { total?: number } | null
      total = typeof withTotal?.total === 'number' ? withTotal.total : users.length
      recent = users
        .slice()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6)
        .map((user) => ({
          id: user.id,
          email: user.email ?? '—',
          provider: providerOf(user),
          confirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
          createdAt: user.created_at,
        }))
    } catch {
      total = null
    }
  }

  return {
    agent,
    studio,
    avatar,
    interviews,
    users: { total, recent },
    services: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      upstash: Boolean(
        process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ),
      serviceRole: isServiceConfigured(),
      elastic: Boolean(process.env.ELASTIC_LOGS_URL && process.env.ELASTIC_LOGS_API_KEY),
    },
  }
}
