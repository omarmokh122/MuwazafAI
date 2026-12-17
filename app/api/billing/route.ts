import { z } from 'zod'
import { getAccountState } from '@/lib/auth/account'
import { getPlan } from '@/lib/billing/plans'
import { isBillingStoreConfigured, requestPlanUpgrade } from '@/lib/billing/store'
import { logEvent } from '@/lib/observability/logger'
import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'

export const runtime = 'nodejs'

const requestSchema = z.object({ plan: z.string().trim().min(2).max(40) }).strict()

export const POST = withJsonGuard(
  { scope: 'billing:request', schema: requestSchema, limit: 10, windowMs: 60_000, maxBytes: 1024 },
  async (_request, data, context) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with a real account to change plans.', 403)
    }
    if (!isBillingStoreConfigured()) {
      return apiError('Plans are not configured on this deployment.', 503)
    }

    const account = await getAccountState()
    if (account.userId !== context.userId) return apiError('Sign in to continue.', 401)

    const plan = getPlan(data.plan)
    if (!plan || plan.audience !== account.accountType || plan.priceMonthly === 0) {
      return apiError('Choose one of the plans for your account type.', 400)
    }

    const subscription = await requestPlanUpgrade(context.userId, account.accountType, plan.id)
    await logEvent('info', 'billing_upgrade_requested', {
      userId: context.userId,
      plan: plan.id,
    })
    return json({ subscription })
  }
)
