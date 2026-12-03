import { withGetGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import { isJobsStoreConfigured, listOpenJobs } from '@/lib/jobs/store'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'jobs:list', limit: 120, windowMs: 60_000 },
  async () => {
    if (!isJobsStoreConfigured()) {
      return apiError('Job listings are not configured on this deployment.', 503)
    }

    const jobs = await listOpenJobs()
    return json({ jobs })
  }
)
