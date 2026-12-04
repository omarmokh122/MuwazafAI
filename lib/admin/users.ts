import { createServiceClient } from '@/lib/supabase/admin'

export type PlatformUser = {
  id: string
  email: string
  name: string | null
  role: 'admin' | 'user'
  provider: string
  confirmed: boolean
  createdAt: string
  lastSignInAt: string | null
  targetRole: string | null
}

export type PlatformUsersResult = {
  users: PlatformUser[]
  total: number
  verified: number
  admins: number
  configured: boolean
  error?: boolean
}

function providerOf(user: {
  app_metadata?: Record<string, unknown>
  identities?: Array<{ provider?: string }>
}): string {
  const meta = user.app_metadata?.provider
  if (typeof meta === 'string' && meta) return meta
  return user.identities?.[0]?.provider || 'email'
}

type ProfileRow = {
  id: string
  email: string | null
  full_name: string | null
  target_role: string | null
  role: string | null
}

export async function listPlatformUsers(search?: string): Promise<PlatformUsersResult> {
  const service = createServiceClient()
  if (!service) {
    return { users: [], total: 0, verified: 0, admins: 0, configured: false }
  }

  try {
    const { data } = await service.auth.admin.listUsers({ page: 1, perPage: 200 })
    const accountUsers = data?.users ?? []
    const withTotal = data as { total?: number } | null
    const total = typeof withTotal?.total === 'number' ? withTotal.total : accountUsers.length

    const profiles = new Map<string, ProfileRow>()
    const ids = accountUsers.map((user) => user.id)
    if (ids.length > 0) {
      const { data: rows } = await service
        .from('profiles')
        .select('id, email, full_name, target_role, role')
        .in('id', ids)
      for (const row of (rows ?? []) as ProfileRow[]) {
        profiles.set(row.id, row)
      }
    }

    const candidates = accountUsers
      .map((user) => {
        const profile = profiles.get(user.id)
        const role: 'admin' | 'user' = profile?.role === 'admin' ? 'admin' : 'user'
        return {
          id: user.id,
          email: user.email ?? profile?.email ?? '—',
          name: profile?.full_name?.trim() || null,
          role,
          provider: providerOf(user),
          confirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
          createdAt: user.created_at,
          lastSignInAt: user.last_sign_in_at ?? null,
          targetRole: profile?.target_role?.trim() || null,
        } satisfies PlatformUser
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const needle = search?.trim().toLowerCase()
    const filtered = needle
      ? candidates.filter((user) => {
          const haystack = `${user.email} ${user.name ?? ''} ${user.targetRole ?? ''}`.toLowerCase()
          return haystack.includes(needle)
        })
      : candidates

    return {
      users: filtered,
      total,
      verified: candidates.filter((user) => user.confirmed).length,
      admins: candidates.filter((user) => user.role === 'admin').length,
      configured: true,
    }
  } catch (error) {
    console.error('[admin] Failed to list users', error)
    return { users: [], total: 0, verified: 0, admins: 0, configured: true, error: true }
  }
}
