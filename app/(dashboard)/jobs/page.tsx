import { cookies } from 'next/headers'
import { Briefcase } from 'lucide-react'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { isJobsStoreConfigured, listOpenJobs } from '@/lib/jobs/store'
import type { JobWithCompany } from '@/lib/jobs/types'
import { JobsBoard } from '@/components/jobs/jobs-board'

export const dynamic = 'force-dynamic'

export default async function JobsPage() {
  const cookieStore = await cookies()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)

  let jobs: JobWithCompany[] = []
  let setupNeeded = false

  if (isJobsStoreConfigured()) {
    try {
      jobs = await listOpenJobs()
    } catch (error) {
      console.error('[jobs] Failed to load job board', error)
      setupNeeded = true
    }
  } else {
    setupNeeded = true
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            Opportunities
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-el-black">
            Open roles from hiring companies.
          </h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-el-dark-gray">
            Browse live opportunities, match your CV to the description, and apply in one place.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-el-dark-gray shadow-el-card ring-1 ring-black/[0.03]">
          <Briefcase className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
          {jobs.length} {jobs.length === 1 ? 'role' : 'roles'} open
        </span>
      </div>

      {setupNeeded ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800">
          The job board database is not initialised yet. Apply
          <span className="font-semibold"> supabase/migrations/0002_companies_jobs_applications.sql</span>{' '}
          in the Supabase SQL editor, then reload this page.
        </div>
      ) : null}

      {demo ? (
        <div className="rounded-xl border border-el-border-light bg-white px-4 py-3 text-[12.5px] leading-relaxed text-el-dark-gray shadow-el-card">
          You are exploring the demo. You can browse every open role; applying needs a real
          account.
        </div>
      ) : null}

      <JobsBoard jobs={jobs} />
    </div>
  )
}
