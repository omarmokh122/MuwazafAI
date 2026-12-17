import { getAccountTypeForUser } from '@/lib/auth/account'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import {
  createCompany,
  getCompanyForOwner,
  isJobsStoreConfigured,
} from '@/lib/jobs/store'
import { companyRequestSchema } from '@/lib/jobs/types'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'company:read', limit: 120, windowMs: 60_000 },
  async (_request, context) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company profiles are not configured on this deployment.', 503)
    }

    const company = await getCompanyForOwner(context.userId)
    return json({ company })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'company:create',
    schema: companyRequestSchema,
    limit: 5,
    windowMs: 60_000,
    maxBytes: 16 * 1024,
  },
  async (_request, data, context) => {
    if (context.demo || !context.userId) {
      return apiError('Sign in with an account to manage a company.', 403)
    }
    if (!isJobsStoreConfigured()) {
      return apiError('Company profiles are not configured on this deployment.', 503)
    }

    // Candidate and company accounts are separate: only a company account can own a company.
    if ((await getAccountTypeForUser(context.userId)) !== 'company') {
      return apiError('This is a job-seeker account. Sign up as a company to start hiring.', 403)
    }

    const existing = await getCompanyForOwner(context.userId)
    if (existing) {
      return apiError('You already have a company profile on this account.', 409)
    }

    try {
      const company = await createCompany(context.userId, data)
      return json({ company }, { status: 201 })
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        return apiError('You already have a company profile on this account.', 409)
      }
      throw error
    }
  }
)
