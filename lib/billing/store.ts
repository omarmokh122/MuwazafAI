import { createServiceClient } from '@/lib/supabase/admin'
import {
  getPlan,
  resolveEntitlement,
  type Audience,
  type Entitlement,
  type PlanId,
  type SubscriptionRecord,
  type SubscriptionStatus,
} from './plans'

type SubscriptionRow = {
  user_id: string
  audience: Audience
  plan: string
  status: SubscriptionStatus
  trial_ends_at: string | null
  current_period_end: string | null
  requested_plan: string | null
  requested_at: string | null
}

function db() {
  const client = createServiceClient()
  if (!client) throw new Error('Supabase service role is not configured.')
  return client
}

export function isBillingStoreConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

function toRecord(row: SubscriptionRow): SubscriptionRecord {
  return {
    userId: row.user_id,
    audience: row.audience,
    plan: (getPlan(row.plan)?.id ?? row.plan) as PlanId,
    status: row.status,
    trialEndsAt: row.trial_ends_at,
    currentPeriodEnd: row.current_period_end,
    requestedPlan: (getPlan(row.requested_plan)?.id ?? null) as PlanId | null,
    requestedAt: row.requested_at,
  }
}

export async function getSubscription(userId: string): Promise<SubscriptionRecord | null> {
  const { data, error } = await db()
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return data ? toRecord(data as SubscriptionRow) : null
}

export async function getEntitlement(userId: string, audience: Audience): Promise<Entitlement> {
  let subscription: SubscriptionRecord | null = null
  try {
    subscription = await getSubscription(userId)
  } catch {
    // Before migration 0005 is applied there is no subscriptions table: fall back
    // to the audience's free tier rather than locking people out.
    subscription = null
  }
  return resolveEntitlement(audience, subscription?.audience === audience ? subscription : null)
}

export async function requestPlanUpgrade(
  userId: string,
  audience: Audience,
  plan: PlanId
): Promise<SubscriptionRecord> {
  const now = new Date().toISOString()
  const existing = await getSubscription(userId)

  if (!existing) {
    const { data, error } = await db()
      .from('subscriptions')
      .insert({
        user_id: userId,
        audience,
        plan: audience === 'company' ? 'company_starter' : 'candidate_free',
        status: audience === 'company' ? 'expired' : 'active',
        requested_plan: plan,
        requested_at: now,
      })
      .select('*')
      .single()
    if (error) throw error
    return toRecord(data as SubscriptionRow)
  }

  const { data, error } = await db()
    .from('subscriptions')
    .update({ requested_plan: plan, requested_at: now, updated_at: now })
    .eq('user_id', userId)
    .select('*')
    .single()
  if (error) throw error
  return toRecord(data as SubscriptionRow)
}

export async function adminSetSubscription(input: {
  userId: string
  audience: Audience
  plan: PlanId
  status: SubscriptionStatus
  months: number | null
  adminId: string
}): Promise<SubscriptionRecord> {
  const now = new Date()
  const periodEnd =
    input.status === 'active' && input.months
      ? new Date(now.getTime() + input.months * 30 * 86_400_000).toISOString()
      : null
  const trialEnd =
    input.status === 'trialing' ? new Date(now.getTime() + 14 * 86_400_000).toISOString() : null

  const { data, error } = await db()
    .from('subscriptions')
    .upsert(
      {
        user_id: input.userId,
        audience: input.audience,
        plan: input.plan,
        status: input.status,
        trial_ends_at: trialEnd,
        current_period_end: periodEnd,
        requested_plan: null,
        requested_at: null,
        updated_by: input.adminId,
        updated_at: now.toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single()

  if (error) throw error
  return toRecord(data as SubscriptionRow)
}

export type AdminSubscriptionView = SubscriptionRecord & {
  email: string | null
  fullName: string | null
  companyName: string | null
}

export async function listSubscriptionsForAdmin(): Promise<AdminSubscriptionView[]> {
  const client = db()
  const { data, error } = await client
    .from('subscriptions')
    .select('*')
    .order('requested_at', { ascending: false, nullsFirst: false })
    .order('updated_at', { ascending: false })
    .limit(300)

  if (error) throw error
  const rows = (data ?? []) as SubscriptionRow[]
  const ids = rows.map((row) => row.user_id)
  if (ids.length === 0) return []

  const [{ data: profiles }, { data: companies }] = await Promise.all([
    client.from('profiles').select('id, email, full_name').in('id', ids),
    client.from('companies').select('owner_id, name').in('owner_id', ids),
  ])

  const profileById = new Map(
    ((profiles ?? []) as Array<{ id: string; email: string | null; full_name: string | null }>).map(
      (row) => [row.id, row]
    )
  )
  const companyByOwner = new Map(
    ((companies ?? []) as Array<{ owner_id: string; name: string }>).map((row) => [
      row.owner_id,
      row.name,
    ])
  )

  return rows.map((row) => ({
    ...toRecord(row),
    email: profileById.get(row.user_id)?.email ?? null,
    fullName: profileById.get(row.user_id)?.full_name ?? null,
    companyName: companyByOwner.get(row.user_id) ?? null,
  }))
}

function monthStart(): string {
  const start = new Date()
  start.setUTCDate(1)
  start.setUTCHours(0, 0, 0, 0)
  return start.toISOString()
}

/** Practice interviews the candidate started this calendar month. */
export async function countPracticeInterviewsThisMonth(userId: string): Promise<number> {
  const { count, error } = await db()
    .from('interview_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('kind', 'practice')
    .gte('created_at', monthStart())
  if (error) throw error
  return count ?? 0
}

/**
 * AI interviews a company used this calendar month: one per applicant and job, so a
 * candidate retrying the same interview does not use up more of the company's quota.
 */
export async function countCompanyInterviewsThisMonth(companyId: string): Promise<number> {
  const { data, error } = await db()
    .from('interview_usage')
    .select('user_id, job_id')
    .eq('company_id', companyId)
    .eq('kind', 'job')
    .gte('created_at', monthStart())
    .limit(20_000)
  if (error) throw error
  const pairs = new Set((data ?? []).map((row) => `${row.user_id}:${row.job_id}`))
  return pairs.size
}

/** How many times this candidate started this job's interview this month. */
export async function countJobInterviewAttempts(userId: string, jobId: string): Promise<number> {
  const { count, error } = await db()
    .from('interview_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('job_id', jobId)
    .gte('created_at', monthStart())
  if (error) throw error
  return count ?? 0
}

export async function recordInterviewUsage(input: {
  userId: string
  kind: 'practice' | 'job'
  jobId?: string | null
  companyId?: string | null
}): Promise<void> {
  const { error } = await db().from('interview_usage').insert({
    user_id: input.userId,
    kind: input.kind,
    job_id: input.jobId ?? null,
    company_id: input.companyId ?? null,
  })
  if (error) throw error
}

/** Jobs the company published (first opened) this calendar month. */
export async function countJobPostsThisMonth(companyId: string, excludeJobId?: string): Promise<number> {
  let query = db()
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .gte('published_at', monthStart())
  if (excludeJobId) query = query.neq('id', excludeJobId)
  const { count, error } = await query
  if (error) throw error
  return count ?? 0
}

export async function jobWasPublished(jobId: string): Promise<boolean> {
  const { data, error } = await db()
    .from('jobs')
    .select('published_at')
    .eq('id', jobId)
    .maybeSingle()
  if (error) throw error
  return Boolean((data as { published_at: string | null } | null)?.published_at)
}
