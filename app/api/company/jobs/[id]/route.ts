import { openJobBlockReason } from '@/lib/billing/guards'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import {
  getCompanyForOwner,
  getCompanyJobDetail,
  isJobsStoreConfigured,
  updateCompanyJob,
} from '@/lib/jobs/store'
import { isUuid, jobUpdateSchema } from '@/lib/jobs/types'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

async function resolveJobId(routeContext?: unknown): Promise<string | null> {
  if (!routeContext) return null
  const { id } = await (routeContext as RouteContext).params
  return isUuid(id) ? id : null
}

export const GET = withGetGuard(
  { scope: 'company:jobs:detail', limit: 120, windowMs: 60_000 },
  async (_request, context, routeContext) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company jobs are not configured on this deployment.', 503)
    }

    const jobId = await resolveJobId(routeContext)
    if (!jobId) return apiError('Job not found.', 404)

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Company profile not found.', 404)

    const detail = await getCompanyJobDetail(company.id, jobId)
    if (!detail) return apiError('Job not found.', 404)

    return json(detail)
  }
)

export const PUT = withJsonGuard(
  {
    scope: 'company:jobs:update',
    schema: jobUpdateSchema,
    limit: 30,
    windowMs: 60_000,
    maxBytes: 64 * 1024,
  },
  async (_request, data, context, routeContext) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company jobs are not configured on this deployment.', 503)
    }

    const jobId = await resolveJobId(routeContext)
    if (!jobId) return apiError('Job not found.', 404)

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Company profile not found.', 404)

    if (data.status === 'open') {
      const blocked = await openJobBlockReason(context.userId, company.id, jobId)
      if (blocked) return apiError(blocked, 402)
    }

    const job = await updateCompanyJob(company.id, jobId, data)
    return json({ job })
  }
)
