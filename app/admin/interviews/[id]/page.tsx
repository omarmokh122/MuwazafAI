import { notFound } from 'next/navigation'
import { getInterviewReport } from '@/lib/interviews/store'
import type { InterviewReport } from '@/lib/interviews/types'
import { ReportDetail } from '@/components/interviews/report-detail'

export const dynamic = 'force-dynamic'

const REPORT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AdminInterviewReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!REPORT_ID.test(id)) notFound()

  let report: InterviewReport | null = null
  let loadFailed = false
  try {
    report = await getInterviewReport({ id, demo: false, ip: '', admin: true })
  } catch (error) {
    console.error('[admin] Failed to load interview report', error)
    loadFailed = true
  }

  if (loadFailed) {
    return (
      <div className="rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold">Reports are being set up.</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-el-dark-gray">
          Apply <span className="font-semibold">supabase/migrations/0003_interview_reports.sql</span>{' '}
          in the Supabase SQL editor, then reload this page.
        </p>
      </div>
    )
  }

  if (!report) notFound()

  return (
    <ReportDetail
      report={report}
      backHref="/admin/interviews"
      backLabel="All interview reports"
      practiceHref={null}
    />
  )
}
