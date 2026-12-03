import { getAdminState } from '@/lib/auth/admin'
import { apiError, json } from '@/lib/security/http'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import {
  isJobsStoreConfigured,
  listCompaniesForAdmin,
  reviewCompany,
} from '@/lib/jobs/store'
import { adminCompanyReviewSchema } from '@/lib/jobs/types'

export const runtime = 'nodejs'

async function requireAdmin(): Promise<Response | null> {
  const state = await getAdminState()
  if (!state.isAdmin) return apiError('Admin access required.', 403)
  return null
}

export const GET = withGetGuard(
  { scope: 'admin:companies:list', limit: 60, windowMs: 60_000 },
  async () => {
    const denied = await requireAdmin()
    if (denied) return denied
    if (!isJobsStoreConfigured()) {
      return apiError('Company profiles are not configured on this deployment.', 503)
    }

    const companies = await listCompaniesForAdmin()
    return json({ companies })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'admin:companies:review',
    schema: adminCompanyReviewSchema,
    limit: 30,
    windowMs: 60_000,
    maxBytes: 2 * 1024,
  },
  async (_request, data) => {
    const denied = await requireAdmin()
    if (denied) return denied
    if (!isJobsStoreConfigured()) {
      return apiError('Company profiles are not configured on this deployment.', 503)
    }

    const state = await getAdminState()
    if (!state.userId) return apiError('Admin access required.', 403)

    const company = await reviewCompany(data.companyId, data.action, state.userId)
    if (!company) return apiError('Company not found.', 404)

    return json({ company })
  }
)
