import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import {
  getCompanyForOwner,
  isJobsStoreConfigured,
  setApplicationStatusForCompany,
} from '@/lib/jobs/store'
import { applicationStatusSchema, isUuid } from '@/lib/jobs/types'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

export const PATCH = withJsonGuard(
  {
    scope: 'company:applications:status',
    schema: applicationStatusSchema,
    limit: 60,
    windowMs: 60_000,
    maxBytes: 2 * 1024,
  },
  async (_request, data, context, routeContext) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Applications are not configured on this deployment.', 503)
    }

    if (!routeContext) return apiError('Application not found.', 404)
    const { id } = await (routeContext as RouteContext).params
    if (!isUuid(id)) return apiError('Application not found.', 404)

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Company profile not found.', 404)

    const updated = await setApplicationStatusForCompany(company.id, id, data.status)
    if (!updated) return apiError('Application not found.', 404)

    return json({ ok: true, status: data.status })
  }
)
