import { getAccountTypeForUser } from '@/lib/auth/account'
import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import { applyToJob, isJobsStoreConfigured } from '@/lib/jobs/store'
import { applySchema, cleanOptional, isUuid } from '@/lib/jobs/types'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

export const POST = withJsonGuard(
  {
    scope: 'jobs:apply',
    schema: applySchema,
    limit: 10,
    windowMs: 60_000,
    maxBytes: 16 * 1024,
  },
  async (_request, data, context, routeContext) => {
    if (!routeContext) return apiError('Job not found.', 404)
    const { id } = await (routeContext as RouteContext).params
    if (!isUuid(id)) return apiError('Job not found.', 404)

    if (context.demo || !context.userId) {
      return apiError('Create an account to apply for this role.', 403)
    }

    if (!isJobsStoreConfigured()) {
      return apiError('Applications are not configured on this deployment.', 503)
    }

    if ((await getAccountTypeForUser(context.userId)) === 'company') {
      return apiError('Company accounts cannot apply to jobs. Use a job-seeker account to apply.', 403)
    }

    const result = await applyToJob(id, context.userId, cleanOptional(data.coverLetter))

    if (!result.ok) {
      if (result.reason === 'duplicate') {
        return apiError('You have already applied to this role.', 409)
      }
      if (result.reason === 'closed') {
        return apiError('This role is no longer accepting applications.', 409)
      }
      return apiError('Job not found.', 404)
    }

    return json({ ok: true }, { status: 201 })
  }
)
