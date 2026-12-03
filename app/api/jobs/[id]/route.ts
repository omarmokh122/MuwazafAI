import { withGetGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import { getJobDetail, isJobsStoreConfigured } from '@/lib/jobs/store'
import { isUuid } from '@/lib/jobs/types'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

export const GET = withGetGuard(
  { scope: 'jobs:detail', limit: 120, windowMs: 60_000 },
  async (_request, context, routeContext) => {
    if (!routeContext) return apiError('Job not found.', 404)
    const { id } = await (routeContext as RouteContext).params
    if (!isUuid(id)) return apiError('Job not found.', 404)

    if (!isJobsStoreConfigured()) {
      return apiError('Job listings are not configured on this deployment.', 503)
    }

    const detail = await getJobDetail(id, context.demo ? undefined : context.userId)
    if (!detail) return apiError('Job not found.', 404)

    return json(detail)
  }
)
