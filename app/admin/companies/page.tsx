import { CompaniesReview } from '@/components/admin/companies-review'

export const dynamic = 'force-dynamic'

export default function AdminCompaniesPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          Hiring partners
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Company approvals</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
          Approve companies before they can publish roles on the job board. Approved companies
          appear to candidates within the workspace.
        </p>
      </div>

      <CompaniesReview />
    </div>
  )
}
