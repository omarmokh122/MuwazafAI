import Link from 'next/link'
import { ArrowRight, ClipboardList, Sparkles, Target } from 'lucide-react'
import { listAllReports } from '@/lib/interviews/store'
import type { InterviewReport } from '@/lib/interviews/types'

export const dynamic = 'force-dynamic'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function scoreChip(score: number): string {
  if (score >= 75) return 'bg-emerald-50 text-emerald-700'
  if (score >= 50) return 'bg-amber-50 text-amber-700'
  return 'bg-red-50 text-red-700'
}

export default async function AdminInterviewsPage() {
  let reports: InterviewReport[] = []
  let setupNeeded = false

  try {
    reports = await listAllReports()
  } catch (error) {
    console.error('[admin] Failed to load interview reports', error)
    setupNeeded = true
  }

  const average =
    reports.length > 0
      ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / reports.length)
      : null
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1_000
  const last7 = reports.filter((report) => new Date(report.createdAt).getTime() >= weekAgo).length

  const stats = [
    { label: 'Reports', value: reports.length, icon: ClipboardList },
    { label: 'Average score', value: average ?? '—', icon: Target },
    { label: 'Last 7 days', value: last7, icon: Sparkles },
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          Hiring intelligence
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Interview reports</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
          Every scored session Nadia runs for a signed-in candidate, with the criteria breakdown and
          full transcript. Use it to verify quality and spot coaching gaps.
        </p>
      </div>

      {setupNeeded ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800">
          The interview report table is not available. Apply
          <span className="font-semibold"> supabase/migrations/0003_interview_reports.sql</span> in
          the Supabase SQL editor, then reload this page.
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Interview stats">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
                {stat.label}
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-el-near-white text-el-dark-gray">
                <stat.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums text-el-black">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl bg-white shadow-el-card ring-1 ring-black/[0.03]">
        <div className="flex items-center justify-between border-b border-black/[0.05] px-5 py-3">
          <h2 className="text-[14px] font-semibold text-el-black">Scored sessions</h2>
          <span className="text-[11px] text-el-warm-gray">Latest 200</span>
        </div>

        {reports.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-[13px] font-medium text-el-black">No reports yet.</p>
            <p className="mt-1 text-[12px] text-el-dark-gray">
              Reports appear as candidates finish interviews with Nadia.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-el-near-white text-[10.5px] uppercase tracking-wide text-el-warm-gray">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Candidate</th>
                    <th className="px-5 py-2.5 font-semibold">Role</th>
                    <th className="px-5 py-2.5 font-semibold">Score</th>
                    <th className="px-5 py-2.5 font-semibold">Verdict</th>
                    <th className="px-5 py-2.5 font-semibold">When</th>
                    <th className="px-5 py-2.5 font-semibold text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-el-black">{report.candidateEmail ?? 'Unknown account'}</p>
                        <p className="text-[11px] text-el-warm-gray">
                          {report.transcript.filter((turn) => turn.role === 'candidate').length} answers
                        </p>
                      </td>
                      <td className="px-5 py-3 text-el-dark-gray">{report.roleTitle}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-[12px] font-semibold tabular-nums ${scoreChip(report.score)}`}
                        >
                          {report.score}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-el-dark-gray">{report.verdict}</td>
                      <td className="px-5 py-3 text-el-warm-gray">{formatDate(report.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/admin/interviews/${report.id}`}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-el-black hover:underline"
                        >
                          Open
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-black/[0.05] md:hidden">
              {reports.map((report) => (
                <Link
                  key={report.id}
                  href={`/admin/interviews/${report.id}`}
                  className="block px-4 py-3 hover:bg-el-near-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-el-black">
                        {report.candidateEmail ?? 'Unknown account'}
                      </p>
                      <p className="text-[11px] text-el-warm-gray">{report.roleTitle}</p>
                    </div>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums ${scoreChip(report.score)}`}
                    >
                      {report.score}
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-el-warm-gray">
                    {report.verdict} · {formatDate(report.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>

      <p className="rounded-xl border border-el-border-light bg-white px-4 py-3 text-[12px] leading-relaxed text-el-dark-gray shadow-el-card">
        Demo-session reports are kept in the demo browser for privacy and are not listed here.
        Sign in with a real account to see reports in this dashboard.
      </p>
    </div>
  )
}
