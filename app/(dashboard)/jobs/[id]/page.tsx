import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Building2, Clock, MapPin, Mic, Wallet } from 'lucide-react'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { createClient } from '@/lib/supabase/server'
import { getJobDetail, isJobsStoreConfigured } from '@/lib/jobs/store'
import type { JobDetail } from '@/lib/jobs/store'
import { isUuid } from '@/lib/jobs/types'
import { ApplyForm } from '@/components/jobs/apply-form'
import { getAccountState } from '@/lib/auth/account'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

function salaryLabel(detail: JobDetail): string {
  const { job } = detail
  if (job.salary_min === null && job.salary_max === null) return 'Salary not disclosed'
  const format = (value: number) => value.toLocaleString('en-US')
  if (job.salary_min !== null && job.salary_max !== null) {
    return `${job.currency} ${format(job.salary_min)} – ${format(job.salary_max)}`
  }
  if (job.salary_min !== null) return `From ${job.currency} ${format(job.salary_min)}`
  return `Up to ${job.currency} ${format(job.salary_max as number)}`
}

function metaLabel(value: string): string {
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!isUuid(id)) notFound()

  const cookieStore = await cookies()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)
  const viewerIsCompany = (await getAccountState()).accountType === 'company'

  let userId: string | undefined
  if (!demo) {
    try {
      const supabase = await createClient()
      const { data } = await supabase.auth.getUser()
      userId = data.user?.id
    } catch {
      userId = undefined
    }
  }

  let detail: JobDetail | null = null
  let setupNeeded = false

  if (isJobsStoreConfigured()) {
    try {
      detail = await getJobDetail(id, userId)
    } catch (error) {
      console.error('[jobs] Failed to load job detail', error)
      setupNeeded = true
    }
  } else {
    setupNeeded = true
  }

  if (!detail) {
    if (setupNeeded) {
      return (
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
          <h1 className="text-[20px] font-semibold text-el-black">Job board is being set up.</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-el-dark-gray">
            Apply the companies/jobs migration in Supabase, then reload this page. See
            docs/companies-jobs-setup.md for the exact steps.
          </p>
          <Link href="/jobs" className="mt-4 inline-flex text-[13px] font-semibold text-el-black underline-offset-4 hover:underline">
            Back to all roles
          </Link>
        </div>
      )
    }
    notFound()
  }

  return (
    <div className="space-y-6 pb-12">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-el-dark-gray hover:text-el-black"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All open roles
      </Link>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-2xl bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-[26px] font-semibold tracking-tight text-el-black">
                  {detail.job.title}
                </h1>
                <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] text-el-dark-gray">
                  <Building2 className="h-4 w-4 text-el-warm-gray" aria-hidden="true" />
                  {detail.companyName}
                  {detail.companyWebsite ? (
                    <a
                      href={detail.companyWebsite}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ms-1 text-[12px] font-medium text-el-black underline-offset-4 hover:underline"
                    >
                      Website
                    </a>
                  ) : null}
                </p>
              </div>
              <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">Open</Badge>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[11.5px] text-el-dark-gray">
              {detail.job.location || detail.companyLocation ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-el-near-white px-2.5 py-1">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {detail.job.location || detail.companyLocation}
                </span>
              ) : null}
              <span className="rounded-full bg-el-near-white px-2.5 py-1">
                {metaLabel(detail.job.work_mode)}
              </span>
              <span className="rounded-full bg-el-near-white px-2.5 py-1">
                {metaLabel(detail.job.employment_type)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-el-near-white px-2.5 py-1">
                <Wallet className="h-3 w-3" aria-hidden="true" />
                {salaryLabel(detail)}
              </span>
            </div>

            {detail.job.skills.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {detail.job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-el-border-light bg-white px-2.5 py-1 text-[11px] font-medium text-el-dark-gray"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-6 border-t border-el-border-light pt-5">
              <h2 className="text-[15px] font-semibold text-el-black">Role description</h2>
              <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-el-dark-gray">
                {detail.job.description}
              </p>
            </div>

            {detail.companyAbout ? (
              <div className="mt-6 border-t border-el-border-light pt-5">
                <h2 className="text-[15px] font-semibold text-el-black">About {detail.companyName}</h2>
                <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-el-dark-gray">
                  {detail.companyAbout}
                </p>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4">
          {viewerIsCompany ? (
            <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
              <h2 className="text-[15px] font-semibold text-el-black">Viewing as a company</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-el-warm-gray">
                This is how candidates see the listing. Manage your own jobs and applicants from your
                hiring dashboard.
              </p>
              <Link
                href="/company"
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
              >
                Open hiring dashboard
              </Link>
            </section>
          ) : (
            <>
            <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
              <h2 className="text-[15px] font-semibold text-el-black">Apply</h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-el-warm-gray">
                Your application goes straight to {detail.companyName}.
              </p>
              <div className="mt-4">
                <ApplyForm
                  jobId={detail.job.id}
                  applied={detail.applied}
                  applicationStatus={detail.applicationStatus}
                  demo={demo}
                />
              </div>
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-el-black">
                <Mic className="h-4 w-4" aria-hidden="true" />
                Practice the interview
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-el-warm-gray">
                The AI interviewer will question you on this job description, score each round, and save the
                report to your history.
              </p>
              <Link
                href={`/interview-avatar?job=${detail.job.id}`}
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
              >
                Start a JD-based interview
              </Link>
            </section>
            </>
          )}

          <section className="rounded-2xl border border-el-border-light bg-white p-3 text-[12px] text-el-warm-gray">
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Posted{' '}
              {new Date(detail.job.created_at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
