import { cookies } from 'next/headers'
import Link from 'next/link'
import { Clock, Lock, Workflow } from 'lucide-react'
import { CompanyInterviewerEditor } from '@/components/company/company-interviewer-editor'
import { InterviewerSettingsForm } from '@/components/company/interviewer-settings-form'
import { companyCanBrandInterviewer, companyCanCustomizeInterviewer } from '@/lib/billing/guards'
import { DEFAULT_INTERVIEWER_SETTINGS } from '@/lib/company-interviewer/settings'
import {
  getCompanyInterviewer,
  isCompanyInterviewerStoreConfigured,
} from '@/lib/company-interviewer/store'
import type { CompanyInterviewer } from '@/lib/company-interviewer/types'
import {
  redactInterviewerForCompany,
  resolveInterviewerAgent,
} from '@/lib/company-interviewer/workflow'
import { getCompanyForOwner, isJobsStoreConfigured } from '@/lib/jobs/store'
import type { CompanyRecord } from '@/lib/jobs/types'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function Notice({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
      <Workflow className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
      <h1 className="mt-3 text-[20px] font-semibold text-el-black">{title}</h1>
      <div className="mt-2 text-[13.5px] leading-relaxed text-el-dark-gray">{children}</div>
    </div>
  )
}

export default async function CompanyInterviewerPage() {
  const cookieStore = await cookies()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)

  if (demo) {
    return (
      <Notice title="Company Agent Studio">
        <p>Demo sessions are for candidates. Sign in with a company account to manage its interviewer.</p>
      </Notice>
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
      <Notice title="Sign in to continue.">
        <p>The company interviewer studio needs a signed-in company account.</p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
        >
          Sign in
        </Link>
      </Notice>
    )
  }

  if (!isJobsStoreConfigured() || !isCompanyInterviewerStoreConfigured()) {
    return (
      <Notice title="Company interviewers are being set up.">
        <p>
          Add the Supabase service role key, then apply migrations 0002 and 0004. The interview
          workflow will appear here after the platform assigns one.
        </p>
      </Notice>
    )
  }

  let company: CompanyRecord | null = null
  try {
    company = await getCompanyForOwner(userId)
  } catch {
    return (
      <Notice title="Company workspace is being set up.">
        <p>Apply the companies migration in Supabase, then reload this page.</p>
      </Notice>
    )
  }

  if (!company) {
    return (
      <Notice title="Create a company profile first.">
        <p>Your company profile is required before the platform can assign an interviewer.</p>
        <Link
          href="/company"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
        >
          Go to company workspace
        </Link>
      </Notice>
    )
  }

  if (company.status !== 'approved') {
    return (
      <Notice title="Your interviewer activates after approval.">
        <p>
          The platform can prepare a workflow for your company now, but it becomes available to
          candidates once your company profile is approved.
        </p>
        <Link
          href="/company"
          className="mt-4 inline-flex h-10 items-center rounded-xl border border-el-border-light px-4 text-[12.5px] font-medium text-el-black hover:bg-el-near-white"
        >
          Back to company workspace
        </Link>
      </Notice>
    )
  }

  let interviewer: CompanyInterviewer | null = null
  try {
    interviewer = await getCompanyInterviewer(company.id)
  } catch {
    return (
      <Notice title="Company interviewers are being set up.">
        <p>Apply migration 0004 in Supabase, then reload this page.</p>
      </Notice>
    )
  }

  const adminFlag = interviewer?.companyCanEdit ?? false
  const [canBrand, canCustomize] = await Promise.all([
    companyCanBrandInterviewer(company.owner_id, adminFlag).catch(() => adminFlag),
    companyCanCustomizeInterviewer(company.owner_id, adminFlag).catch(() => adminFlag),
  ])

  const settingsForm = (
    <InterviewerSettingsForm
      key={interviewer?.updatedAt ?? 'new'}
      companyName={company.name}
      canEdit={canBrand}
      initial={{
        name: interviewer?.name ?? 'Nadia',
        tagline: interviewer?.tagline ?? null,
        settings: interviewer?.settings ?? DEFAULT_INTERVIEWER_SETTINGS,
      }}
    />
  )

  if (canCustomize && interviewer) {
    return (
      <div className="space-y-6">
        {settingsForm}
        <CompanyInterviewerEditor
          key={interviewer.updatedAt}
          interviewer={redactInterviewerForCompany(interviewer)}
          companyName={company.name}
        />
      </div>
    )
  }

  const agent = interviewer ? resolveInterviewerAgent(interviewer.workflow) : null

  return (
    <div className="space-y-6">
      {settingsForm}

      <section className="rounded-2xl bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-el-black">Interview workflow</h2>
            <p className="mt-1 max-w-xl text-[13px] text-el-warm-gray">
              {canCustomize
                ? 'Save your interviewer above to unlock the workflow editor: persona, questions and your hiring playbook.'
                : 'On the Growth plan you can edit the full workflow: the persona, the questions and your hiring playbook.'}
            </p>
          </div>
          {!canCustomize ? (
            <Link
              href="/billing"
              className="inline-flex items-center gap-1.5 rounded-full bg-el-near-white px-3 py-1.5 text-[11.5px] font-semibold text-el-dark-gray ring-1 ring-black/[0.05] hover:text-el-black"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Growth plan
            </Link>
          ) : null}
        </div>

        {interviewer ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-el-near-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">Workflow</p>
              <p className="mt-1 text-[13px] font-medium text-el-black">{interviewer.workflow.name}</p>
              <p className="mt-1 text-[11.5px] text-el-warm-gray">{interviewer.workflow.nodes.length} steps</p>
            </div>
            <div className="rounded-xl bg-el-near-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">Live interviews</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-el-black">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {interviewer.enabled ? 'Active' : 'Paused by platform'}
              </p>
            </div>
          </div>
        ) : null}

        {agent && !canCustomize ? (
          <div className="mt-5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
              Interviewer instructions (read only)
            </p>
            <pre className="mt-1.5 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl bg-el-near-white p-4 text-[12px] leading-relaxed text-el-dark-gray">
              {agent.persona}
            </pre>
          </div>
        ) : null}
      </section>

      <Link
        href="/company"
        className="inline-flex h-10 items-center rounded-xl border border-el-border-light px-4 text-[12.5px] font-medium text-el-black hover:bg-el-near-white"
      >
        Back to hiring dashboard
      </Link>
    </div>
  )
}
