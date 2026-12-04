import Link from 'next/link'
import {
  ArrowLeft,
  Bot,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react'
import type { InterviewReport } from '@/lib/interviews/types'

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

function scoreTone(score: number): { stroke: string; text: string } {
  if (score >= 75) return { stroke: '#059669', text: 'text-emerald-700' }
  if (score >= 50) return { stroke: '#d97706', text: 'text-amber-700' }
  return { stroke: '#dc2626', text: 'text-red-700' }
}

function ScoreRing({ score }: { score: number }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100)
  const tone = scoreTone(score)
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#e7e7e4" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-[22px] font-semibold leading-none tabular-nums ${tone.text}`}>
          {Math.round(score)}
        </span>
        <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-el-warm-gray">
          / 100
        </span>
      </div>
    </div>
  )
}

export function ReportDetail({
  report,
  backHref,
  backLabel,
  practiceHref,
}: {
  report: InterviewReport
  backHref: string
  backLabel: string
  practiceHref?: string | null
}) {
  const practice =
    practiceHref === null
      ? null
      : practiceHref ?? (report.jobId ? `/interview-avatar?job=${report.jobId}` : '/interview-avatar')

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-el-warm-gray hover:text-el-black"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            {backLabel}
          </Link>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            Interview report
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-el-black md:text-[30px]">
            {report.roleTitle}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-el-dark-gray">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
              {formatDate(report.createdAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Bot className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
              {report.agentName ?? 'Nadia'}
            </span>
            {report.candidateEmail ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
                  {report.candidateEmail}
                </span>
              </>
            ) : null}
          </p>
        </div>
        <span
          className={
            report.source === 'demo'
              ? 'rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-700'
              : 'rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700'
          }
        >
          {report.source === 'demo' ? 'Demo session' : 'Saved to account'}
        </span>
      </div>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-2">
          <div className="flex flex-wrap items-start gap-4">
            <ScoreRing score={report.score} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
                Overall score
              </p>
              <p className="mt-1 text-[15px] font-semibold text-el-black">{report.verdict}</p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-el-dark-gray">{report.summary}</p>
            </div>
          </div>

          {report.criteria.length > 0 ? (
            <div className="mt-5 border-t border-black/[0.05] pt-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-el-dark-gray">
                <Target className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
                Score breakdown
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {report.criteria.map((criterion) => (
                  <div key={criterion.label}>
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-medium text-el-black">{criterion.label}</span>
                      <span className="tabular-nums text-el-dark-gray">{Math.round(criterion.score)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-el-light-gray">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.min(100, Math.max(0, criterion.score))}%` }}
                      />
                    </div>
                    {criterion.note ? (
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-el-warm-gray">
                        {criterion.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
              Session
            </p>
            <div className="mt-2 space-y-2 text-[12.5px] text-el-dark-gray">
              <p className="flex items-start gap-2">
                <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-el-warm-gray" aria-hidden="true" />
                {report.roleTitle}
              </p>
              {report.jobId ? (
                <p className="flex items-start gap-2">
                  <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0 text-el-warm-gray" aria-hidden="true" />
                  <Link href={`/jobs/${report.jobId}`} className="font-medium text-el-black hover:underline">
                    View the source job posting
                  </Link>
                </p>
              ) : null}
              <p className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-el-warm-gray" aria-hidden="true" />
                {report.transcript.filter((turn) => turn.role === 'candidate').length} answers scored
              </p>
            </div>
          </div>
          {practice ? (
            <Link
              href={practice}
              className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0b0b0c] px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Practice again
            </Link>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
            What worked
          </p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-el-dark-gray">
            {report.strengths.length === 0 ? (
              <li className="text-el-warm-gray">No strengths recorded.</li>
            ) : (
              report.strengths.map((item) => (
                <li key={item} className="flex gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  {item}
                </li>
              ))
            )}
          </ul>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700">
            What to improve
          </p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-el-dark-gray">
            {report.improvements.length === 0 ? (
              <li className="text-el-warm-gray">No improvement notes recorded.</li>
            ) : (
              report.improvements.map((item) => (
                <li key={item} className="flex gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  {item}
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      {report.jobDescription ? (
        <details className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <summary className="cursor-pointer text-[12.5px] font-semibold text-el-black">
            Job description used for this interview
          </summary>
          <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words text-[12px] leading-relaxed text-el-dark-gray">
            {report.jobDescription}
          </pre>
        </details>
      ) : null}

      <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
        <h2 className="text-[15px] font-semibold text-el-black">Transcript</h2>
        <p className="text-[12px] text-el-warm-gray">Every turn from the scored session.</p>
        <div className="mt-3 space-y-3">
          {report.transcript.length === 0 ? (
            <p className="text-[12.5px] text-el-warm-gray">No transcript was stored for this report.</p>
          ) : (
            report.transcript.map((turn, index) => (
              <div
                key={`${turn.role}-${index}`}
                className={turn.role === 'interviewer' ? 'flex gap-2.5' : 'flex flex-row-reverse gap-2.5'}
              >
                <span
                  className={
                    turn.role === 'interviewer'
                      ? 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0b0b0c] text-[10px] font-semibold text-white'
                      : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-el-light-gray text-[10px] font-semibold text-el-dark-gray'
                  }
                  aria-hidden="true"
                >
                  {turn.role === 'interviewer' ? 'AI' : 'You'}
                </span>
                <div
                  className={
                    turn.role === 'interviewer'
                      ? 'max-w-[85%] rounded-2xl bg-el-near-white px-3.5 py-2.5 text-[13px] leading-relaxed text-el-black'
                      : 'max-w-[85%] rounded-2xl bg-[#0b0b0c] px-3.5 py-2.5 text-[13px] leading-relaxed text-white'
                  }
                >
                  {turn.text}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
