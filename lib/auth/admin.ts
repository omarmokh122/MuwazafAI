import { cache } from 'react'
import { isSupabaseConfigured } from '@/lib/security/session'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/admin'

export type AdminState = {
  isAdmin: boolean
  email?: string
  userId?: string
  source?: 'role' | 'email' | 'profile'
}

function adminEmails(): string[] {
  const raw = `${process.env.ADMIN_EMAILS ?? ''},${process.env.ADMIN_EMAIL ?? ''}`
  return raw
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return adminEmails().includes(email.trim().toLowerCase())
}

export const getAdminState = cache(async (): Promise<AdminState> => {
  if (!isSupabaseConfigured()) return { isAdmin: false }

  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) return { isAdmin: false }

    const email = user.email ?? undefined
    const metadataRole =
      typeof user.app_metadata?.role === 'string' ? user.app_metadata.role : ''

    if (metadataRole === 'admin') {
      return { isAdmin: true, email, userId: user.id, source: 'role' }
    }

    if (isAdminEmail(email)) {
      return { isAdmin: true, email, userId: user.id, source: 'email' }
    }

    const service = createServiceClient()
    if (service) {
      const { data: profile, error } = await service
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()

      if (!error && profile?.role === 'admin') {
        return { isAdmin: true, email, userId: user.id, source: 'profile' }
      }
    }

    return { isAdmin: false, email, userId: user.id }
  } catch {
    return { isAdmin: false }
  }
})
