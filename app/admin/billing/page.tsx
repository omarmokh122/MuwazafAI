import { BillingAdmin } from '@/components/admin/billing-admin'

export const dynamic = 'force-dynamic'

export default function AdminBillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          Subscriptions
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Plans and trials</h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
          Every new account starts a 14-day trial. Activate a plan after payment is confirmed, or
          act on upgrade requests from candidates and companies.
        </p>
      </div>
      <BillingAdmin />
    </div>
  )
}
