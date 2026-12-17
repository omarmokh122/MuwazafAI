import Link from 'next/link'
import { BillingOverview, type BillingSummary } from '@/components/billing/billing-overview'
import { getAccountState } from '@/lib/auth/account'
import {
  countCompanyInterviewsThisMonth,
  countJobPostsThisMonth,
  countPracticeInterviewsThisMonth,
} from '@/lib/billing/store'
import { getCompanyForOwner } from '@/lib/jobs/store'

export const dynamic = 'force-dynamic'

export default async function BillingPage() {
  const account = await getAccountState()

  if (!account.userId || account.demo) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-el-card ring-1 ring-black/[0.03]">
        <h1 className="text-[20px] font-semibold text-el-black">Plans need a real account.</h1>
        <p className="mt-2 text-[13.5px] text-el-dark-gray">
          Demo sessions are free. Create an account to start a 14-day trial.
        </p>
        <Link
          href="/signup"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-el-black px-4 text-[12.5px] font-semibold text-white hover:bg-el-dark-gray"
        >
          Create an account
        </Link>
      </div>
    )
  }

  const entitlement = account.entitlement
  let usage: BillingSummary['usage'] = []
  try {
    if (account.accountType === 'company') {
      const company = await getCompanyForOwner(account.userId)
      if (company) {
        const [posts, interviews] = await Promise.all([
          countJobPostsThisMonth(company.id),
          countCompanyInterviewsThisMonth(company.id),
        ])
        usage = [
          {
            label: { en: 'Job posts this month', ar: 'إعلانات الوظائف هذا الشهر' },
            used: posts,
            limit: entitlement?.limits.jobPostsPerMonth ?? null,
          },
          {
            label: { en: 'AI interviews this month', ar: 'المقابلات هذا الشهر' },
            used: interviews,
            limit: entitlement?.limits.companyInterviewsPerMonth ?? null,
          },
        ]
      }
    } else {
      usage = [
        {
          label: { en: 'Practice interviews this month', ar: 'مقابلات التدريب هذا الشهر' },
          used: await countPracticeInterviewsThisMonth(account.userId),
          limit: entitlement?.limits.practiceInterviewsPerMonth ?? null,
        },
      ]
    }
  } catch {
    // Usage meters need migration 0006; the plan details still render without them.
    usage = []
  }

  const shown = entitlement?.plan ?? entitlement?.planOnRecord ?? null
  const summary: BillingSummary = {
    audience: account.accountType,
    planId: shown?.id ?? null,
    planName: shown?.name ?? null,
    status: entitlement?.status ?? 'none',
    trialDaysLeft: entitlement?.trialDaysLeft ?? null,
    requestedPlanId: entitlement?.requestedPlan?.id ?? null,
    usage,
  }

  return <BillingOverview summary={summary} />
}
