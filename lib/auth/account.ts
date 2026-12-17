import { redirect } from 'next/navigation'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { getAdminState } from '@/lib/auth/admin'
import { getEntitlement } from '@/lib/billing/store'
import type { Audience, Entitlement } from '@/lib/billing/plans'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { createServiceClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export type AccountState = {
  signedIn: boolean
  demo: boolean
  userId?: string
  email?: string
  isAdmin: boolean
  accountType: Audience
  entitlement: Entitlement | null
}

/**
 * Who is signed in, which side of the marketplace they are on, and what their
 * plan allows. The account type comes from the server-managed profile column;
 * owning a company also makes an account a company account (pre-0005 data).
 */
export const getAccountState = cache(async (): Promise<AccountState> => {
  const cookieStore = await cookies()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)
  if (demo) {
    return { signedIn: true, demo: true, isAdmin: false, accountType: 'candidate', entitlement: null }
  }

  const admin = await getAdminState()
  let userId = admin.userId
  let email = admin.email

  if (!userId) {
    try {
      const supabase = await createClient()
      const { data } = await supabase.auth.getUser()
      userId = data.user?.id
      email = data.user?.email ?? undefined
    } catch {
      userId = undefined
    }
  }

  if (!userId) {
    return { signedIn: false, demo: false, isAdmin: false, accountType: 'candidate', entitlement: null }
  }

  const service = createServiceClient()
  const accountType = await getAccountTypeForUser(userId)

  let entitlement: Entitlement | null = null
  try {
    entitlement = service ? await getEntitlement(userId, accountType) : null
  } catch {
    entitlement = null
  }

  return {
    signedIn: true,
    demo: false,
    userId,
    email,
    isAdmin: admin.isAdmin,
    accountType,
    entitlement,
  }
})

/** A user's account type: company if the profile says so or the user owns a company. */
export async function getAccountTypeForUser(userId: string): Promise<Audience> {
  const service = createServiceClient()
  if (!service) return 'candidate'
  const [{ data: profile }, { data: company }] = await Promise.all([
    service.from('profiles').select('account_type').eq('id', userId).maybeSingle(),
    service.from('companies').select('id').eq('owner_id', userId).maybeSingle(),
  ])
  return (profile as { account_type?: string } | null)?.account_type === 'company' || company
    ? 'company'
    : 'candidate'
}

/** Candidate-only sections send company accounts to their hiring dashboard. */
export async function requireCandidateArea(): Promise<void> {
  const account = await getAccountState()
  if (account.signedIn && !account.isAdmin && account.accountType === 'company') redirect('/company')
}

/** Company-only sections send candidate accounts (and demo sessions) to their dashboard. */
export async function requireCompanyArea(): Promise<void> {
  const account = await getAccountState()
  if (account.isAdmin) return
  if (account.demo || (account.signedIn && account.accountType !== 'company')) redirect('/dashboard')
}
