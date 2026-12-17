import { cookies } from 'next/headers'
import Link from 'next/link'
import { Clock, Lock, Workflow } from 'lucide-react'
import { CompanyInterviewerEditor } from '@/components/company/company-interviewer-editor'
import { CreateInterviewerButton } from '@/components/company/create-interviewer-button'
import { companyCanCustomizeInterviewer } from '@/lib/billing/guards'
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

  const canCustomize = await companyCanCustomizeInterviewer(
    company.owner_id,
    interviewer?.companyCanEdit ?? false
  ).catch(() => interviewer?.companyCanEdit ?? false)

  if (!interviewer) {
    return (
      <Notice title={canCustomize ? 'Create your interviewer.' : 'Awaiting a workflow assignment.'}>
        {canCustomize ? (
          <>
            <p>
              Your plan includes a custom interviewer. Start from Nadia&apos;s template, then tune
              her persona, questions and playbook for your roles. Until then, Nadia interviews your
              applicants with the platform defaults.
            </p>
            <CreateInterviewerButton />
          </>
        ) : (
          <p>
            Nadia interviews your applicants with the platform defaults. On the Growth plan you can
            build your own interviewer here, or the Muwaazaf team can assign one for you.
          </p>
        )}
        <Link
          href="/company"
          className="mt-4 inline-flex h-10 items-center rounded-xl border border-el-border-light px-4 text-[12.5px] font-medium text-el-black hover:bg-el-near-white"
        >
          Back to company workspace
        </Link>
      </Notice>
    )
  }

  if (!canCustomize) {
    const agent = resolveInterviewerAgent(interviewer.workflow)
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
                {company.name} · assigned interviewer
              </p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-el-black">
                {interviewer.name}
              </h1>
              <p className="mt-1 text-[13px] text-el-warm-gray">
                {interviewer.tagline || 'Custom interview workflow'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-el-near-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
              <Lock className="h-3 w-3" />
              Read only
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-el-near-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                Workflow
              </p>
              <p className="mt-1 text-[13px] font-medium text-el-black">
                {interviewer.workflow.name}
              </p>
              <p className="mt-1 text-[11.5px] text-el-warm-gray">
                {interviewer.workflow.nodes.length} nodes · {interviewer.workflow.modelId}
              </p>
            </div>
            <div className="rounded-xl bg-el-near-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                Live interviews
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-el-black">
                <Clock className="h-3.5 w-3.5" />
                {interviewer.enabled ? 'Active' : 'Paused by platform'}
              </p>
            </div>
            <div className="rounded-xl bg-el-near-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                Editing
              </p>
              <p className="mt-1 text-[13px] font-medium text-el-black">Not enabled</p>
              <p className="mt-1 text-[11.5px] text-el-warm-gray">
                Contact the platform team to enable workspace editing.
              </p>
            </div>
          </div>

          {agent ? (
            <div className="mt-5 space-y-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                  Interviewer instructions
                </p>
                <pre className="mt-1.5 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-el-near-white p-4 text-[12px] leading-relaxed text-el-dark-gray">
                  {agent.persona}
                </pre>
              </div>
              {agent.notes.length ? (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                    Company playbook
                  </p>
                  <pre className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-el-near-white p-4 text-[12px] leading-relaxed text-el-dark-gray">
                    {agent.notes.join('\n\n---\n\n')}
                  </pre>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-[#fdf1e4] px-4 py-3 text-[12.5px] text-[#8a4b0f]">
              This workflow has no agent instructions yet. The platform team needs to finish it
              before candidates use it.
            </p>
          )}
        </div>

        <Link
          href="/company"
          className="inline-flex h-10 items-center rounded-xl border border-el-border-light px-4 text-[12.5px] font-medium text-el-black hover:bg-el-near-white"
        >
          Back to company workspace
        </Link>
      </div>
    )
  }

  return (
    <CompanyInterviewerEditor
      interviewer={redactInterviewerForCompany(interviewer)}
      companyName={company.name}
    />
  )
}
