import { jobPostBlockReason } from '@/lib/billing/guards'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import {
  createJob,
  getCompanyForOwner,
  isJobsStoreConfigured,
  listCompanyJobs,
} from '@/lib/jobs/store'
import { jobCreateSchema } from '@/lib/jobs/types'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'company:jobs:list', limit: 120, windowMs: 60_000 },
  async (_request, context) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company jobs are not configured on this deployment.', 503)
    }

    const company = await getCompanyForOwner(context.userId)
    if (!company) return json({ company: null, jobs: [] })

    const jobs = await listCompanyJobs(company.id)
    return json({ company, jobs })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'company:jobs:create',
    schema: jobCreateSchema,
    limit: 20,
    windowMs: 60_000,
    maxBytes: 64 * 1024,
  },
  async (_request, data, context) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company jobs are not configured on this deployment.', 503)
    }

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Create your company profile first.', 403)
    if (company.status !== 'approved') {
      return apiError('Your company profile must be approved before posting roles.', 403)
    }

    if (data.status === 'open') {
      const blocked = await jobPostBlockReason(context.userId, company.id)
      if (blocked) return apiError(blocked, 402)
    }

    const job = await createJob(company.id, data)
    return json({ job }, { status: 201 })
  }
)
