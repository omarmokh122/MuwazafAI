import { cookies, headers } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ClipboardList, Sparkles, Target } from 'lucide-react'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { getClientIp } from '@/lib/security/rate-limit'
import { createClient } from '@/lib/supabase/server'
import { isReportsStoreConfigured, listMyReports } from '@/lib/interviews/store'
import type { InterviewReport } from '@/lib/interviews/types'

export const dynamic = 'force-dynamic'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function scoreChip(score: number): string {
  if (score >= 75) return 'bg-emerald-50 text-emerald-700'
  if (score >= 50) return 'bg-amber-50 text-amber-700'
  return 'bg-red-50 text-red-700'
}

export default async function InterviewsPage() {
  const cookieStore = await cookies()
  const headerList = await headers()
  const demo = await verifyDemoToken(cookieStore.get(DEMO_COOKIE)?.value)
  const ip = getClientIp(new Headers(headerList))

  let userId: string | undefined
  if (!demo) {
    try {
      const supabase = await createClient()
      const { data } = await supabase.auth.getUser()
      userId = data.user?.id
    } catch {
      userId = undefined
    }
    if (!userId) redirect('/login?redirect=/interviews')
  }

  let reports: InterviewReport[] = []
  let setupNeeded = false

  if (demo || isReportsStoreConfigured()) {
    try {
      reports = await listMyReports({ demo, userId, ip })
    } catch (error) {
      console.error('[interviews] Failed to load reports', error)
      setupNeeded = true
    }
  } else {
    setupNeeded = true
  }

  const average =
    reports.length > 0
      ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / reports.length)
      : null
  const best = reports.reduce((max, report) => Math.max(max, report.score), 0)

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            Interview history
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-el-black">
            Your interview reports.
          </h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-el-dark-gray">
            Every scored session with Nadia is kept here — score, criteria breakdown, feedback, and
            the full transcript.
          </p>
        </div>
        <Link
          href="/interview-avatar"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          New interview
        </Link>
      </div>

      {setupNeeded ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800">
          Interview reports are not initialised yet. Apply
          <span className="font-semibold"> supabase/migrations/0003_interview_reports.sql</span> in the
          Supabase SQL editor, then reload this page.
        </div>
      ) : null}

      {reports.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-3" aria-label="Report stats">
          <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
              Attempts
            </p>
            <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-el-black">
              {reports.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
              Average score
            </p>
            <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-el-black">
              {average ?? '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
              Personal best
            </p>
            <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-el-black">
              {best}
            </p>
          </div>
        </section>
      ) : null}

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-el-border-light bg-white px-6 py-12 text-center shadow-el-card">
          <Target className="mx-auto h-7 w-7 text-el-warm-gray" aria-hidden="true" />
          <p className="mt-3 text-[15px] font-semibold text-el-black">No interviews recorded yet.</p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-el-dark-gray">
            Run a live interview with Nadia and finish with a score. The report lands here with the
            transcript and improvement plan.
          </p>
          <Link
            href="/interview-avatar"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Start your first interview
          </Link>
        </div>
      ) : (
        <section className="space-y-3" aria-label="Interview reports">
          {reports.map((report) => (
            <Link
              key={report.id}
              href={`/interviews/${report.id}`}
              className="block rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] transition-shadow hover:shadow-lg"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-el-black">{report.roleTitle}</p>
                  <p className="mt-0.5 text-[11.5px] text-el-warm-gray">
                    {formatDate(report.createdAt)} · {report.agentName ?? 'Nadia'}
                    {report.jobId ? ' · tailored to a job posting' : ''}
                  </p>
                  <p className="mt-2 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-el-dark-gray">
                    {report.summary}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                      report.source === 'demo'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {report.source === 'demo' ? 'Demo' : 'Saved'}
                  </span>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums ${scoreChip(report.score)}`}
                  >
                    {report.score}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-black/[0.05] pt-3">
                <span className="rounded-full bg-el-near-white px-2.5 py-1 text-[10.5px] font-medium text-el-dark-gray">
                  {report.verdict}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] text-el-warm-gray">
                  <ClipboardList className="h-3 w-3" aria-hidden="true" />
                  {report.transcript.filter((turn) => turn.role === 'candidate').length} answers
                </span>
                <span className="ms-auto text-[11px] font-medium text-el-black">Open report</span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {demo ? (
        <p className="rounded-xl border border-el-border-light bg-white px-4 py-3 text-[12px] leading-relaxed text-el-dark-gray shadow-el-card">
          You are in the demo. Demo reports are temporary and stay attached to this demo session.
        </p>
      ) : null}
    </div>
  )
}
