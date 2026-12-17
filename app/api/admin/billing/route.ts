import { z } from 'zod'
import { getAdminState } from '@/lib/auth/admin'
import { getPlan, type SubscriptionStatus } from '@/lib/billing/plans'
import {
  adminSetSubscription,
  isBillingStoreConfigured,
  listSubscriptionsForAdmin,
} from '@/lib/billing/store'
import { logEvent } from '@/lib/observability/logger'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'

export const runtime = 'nodejs'

const updateSchema = z
  .object({
    userId: z.string().uuid(),
    plan: z.string().trim().min(2).max(40),
    status: z.enum(['trialing', 'active', 'expired', 'canceled']),
    months: z.number().int().min(1).max(36).nullable().optional(),
  })
  .strict()

async function requireAdmin() {
  const state = await getAdminState()
  if (!state.isAdmin || !state.userId) return null
  return state as typeof state & { userId: string }
}

export const GET = withGetGuard(
  { scope: 'admin:billing:list', limit: 60, windowMs: 60_000 },
  async () => {
    if (!(await requireAdmin())) return apiError('Admin access required.', 403)
    if (!isBillingStoreConfigured()) return apiError('Plans are not configured.', 503)
    return json({ subscriptions: await listSubscriptionsForAdmin() })
  }
)

export const POST = withJsonGuard(
  { scope: 'admin:billing:update', schema: updateSchema, limit: 60, windowMs: 60_000, maxBytes: 2048 },
  async (_request, data) => {
    const admin = await requireAdmin()
    if (!admin) return apiError('Admin access required.', 403)
    if (!isBillingStoreConfigured()) return apiError('Plans are not configured.', 503)

    const plan = getPlan(data.plan)
    if (!plan) return apiError('Unknown plan.', 400)

    const subscription = await adminSetSubscription({
      userId: data.userId,
      audience: plan.audience,
      plan: plan.id,
      status: data.status as SubscriptionStatus,
      months: data.months ?? null,
      adminId: admin.userId,
    })
    await logEvent('info', 'billing_plan_set', {
      adminId: admin.userId,
      userId: data.userId,
      plan: plan.id,
      status: data.status,
    })
    return json({ subscription })
  }
)
