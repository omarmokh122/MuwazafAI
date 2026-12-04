import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { DEMO_COOKIE } from '@/lib/security/constants'
import { verifyDemoToken } from '@/lib/security/demo-session'
import { getClientIp } from '@/lib/security/rate-limit'
import { createClient } from '@/lib/supabase/server'
import { getInterviewReport } from '@/lib/interviews/store'
import type { InterviewReport } from '@/lib/interviews/types'
import { ReportDetail } from '@/components/interviews/report-detail'

export const dynamic = 'force-dynamic'

const REPORT_ID = /^(?:demo_[a-z0-9]{6,40}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

export default async function InterviewReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!REPORT_ID.test(id)) notFound()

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
    if (!userId) redirect(`/login?redirect=/interviews/${id}`)
  }

  let report: InterviewReport | null = null
  let loadFailed = false
  try {
    report = await getInterviewReport({ id, demo, userId, ip })
  } catch (error) {
    console.error('[interviews] Failed to load report', error)
    loadFailed = true
  }

  if (loadFailed) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold text-el-black">Interview reports are being set up.</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-el-dark-gray">
          Apply{' '}
          <span className="font-semibold">supabase/migrations/0003_interview_reports.sql</span> in the
          Supabase SQL editor, then reload this page.
        </p>
      </div>
    )
  }

  if (!report) notFound()

  return (
    <ReportDetail
      report={report}
      backHref="/interviews"
      backLabel="All interview reports"
    />
  )
}
