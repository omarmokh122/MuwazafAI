import { cookies } from 'next/headers'
import Link from 'next/link'
import { Building2 } from 'lucide-react'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { createClient } from '@/lib/supabase/server'
import {
  getCompanyForOwner,
  isJobsStoreConfigured,
  listCompanyJobs,
} from '@/lib/jobs/store'
import type { CompanyRecord, JobRecord } from '@/lib/jobs/types'
import { CompanyRequestForm } from '@/components/company/company-request-form'
import { CompanyWorkspace } from '@/components/company/company-workspace'

export const dynamic = 'force-dynamic'

export default async function CompanyPage() {
  const cookieStore = await cookies()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)

  if (demo) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <Building2 className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
        <h1 className="mt-3 text-[20px] font-semibold text-el-black">Company workspace</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-el-dark-gray">
          Demo sessions are for candidates. Sign in with a real account to create a company
          profile and post roles, or browse the job board from the candidate side.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/jobs"
            className="inline-flex h-10 items-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
          >
            Browse open roles
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-10 items-center rounded-xl border border-el-border-light px-4 text-[12.5px] font-medium text-el-black hover:bg-el-near-white"
          >
            Create an account
          </Link>
        </div>
      </div>
    )
  }

  let userId: string | undefined
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    userId = data.user?.id
  } catch {
    userId = undefined
  }

  if (!userId) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold text-el-black">Sign in to continue.</h1>
        <p className="mt-2 text-[13.5px] text-el-dark-gray">
          The company workspace needs a signed-in account.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
        >
          Sign in
        </Link>
      </div>
    )
  }

  if (!isJobsStoreConfigured()) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold text-el-black">Company workspace is being set up.</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-el-dark-gray">
          Add SUPABASE_SERVICE_ROLE_KEY in Vercel and apply the companies migration in Supabase.
          See docs/companies-jobs-setup.md for the exact steps.
        </p>
      </div>
    )
  }

  let company: CompanyRecord | null = null
  let jobs: Array<JobRecord & { applicationCount: number }> = []
  let setupNeeded = false

  try {
    company = await getCompanyForOwner(userId)
    if (company) jobs = await listCompanyJobs(company.id)
  } catch (error) {
    console.error('[company] Failed to load company workspace', error)
    setupNeeded = true
  }

  if (setupNeeded) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold text-el-black">Company workspace is being set up.</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-el-dark-gray">
          Apply <span className="font-semibold">supabase/migrations/0002_companies_jobs_applications.sql</span>{' '}
          in the Supabase SQL editor, then reload this page. Full instructions live in
          docs/companies-jobs-setup.md.
        </p>
      </div>
    )
  }

  if (!company) {
    return <CompanyRequestForm />
  }

  return <CompanyWorkspace company={company} jobs={jobs} />
}
