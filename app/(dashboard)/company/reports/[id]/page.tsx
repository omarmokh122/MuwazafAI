import { notFound, redirect } from 'next/navigation'
import { ReportDetail } from '@/components/interviews/report-detail'
import { getAccountState } from '@/lib/auth/account'
import { getReportForCompany } from '@/lib/interviews/store'
import { getCompanyForOwner } from '@/lib/jobs/store'

export const dynamic = 'force-dynamic'

const REPORT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function CompanyReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!REPORT_ID.test(id)) notFound()

  const account = await getAccountState()
  if (!account.userId || account.demo) redirect(`/login?redirect=/company/reports/${id}`)

  const company = await getCompanyForOwner(account.userId)
  if (!company) notFound()

  const report = await getReportForCompany({ id, companyId: company.id })
  if (!report) notFound()

  return <ReportDetail report={report} backHref="/company" backLabel="Back to hiring dashboard" />
}
