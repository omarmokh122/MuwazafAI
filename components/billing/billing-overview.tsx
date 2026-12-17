'use client'

import { Clock, ShieldCheck } from 'lucide-react'
import { PlanGrid } from '@/components/billing/plan-grid'
import { useI18n } from '@/components/providers/language-provider'
import type { Audience } from '@/lib/billing/plans'

export type BillingSummary = {
  audience: Audience
  planId: string | null
  planName: { en: string; ar: string } | null
  status: string
  trialDaysLeft: number | null
  requestedPlanId: string | null
  usage: Array<{ label: { en: string; ar: string }; used: number; limit: number | null }>
}

const COPY = {
  en: {
    eyebrow: 'Plans & billing',
    title: { candidate: 'Your plan', company: 'Your company plan' },
    trial: (days: number) => `Free trial · ${days} day${days === 1 ? '' : 's'} left`,
    expired: 'Your trial has ended. Choose a plan to keep hiring.',
    noPlan: 'No active plan',
    note: 'Upgrades are activated by the Muwaazaf team within one business day. You will not be charged until you confirm.',
    unlimited: 'Unlimited',
  },
  ar: {
    eyebrow: 'الباقات والاشتراك',
    title: { candidate: 'باقتك', company: 'باقة شركتك' },
    trial: (days: number) => `تجربة مجانية · متبقٍ ${days} يوم`,
    expired: 'انتهت فترة التجربة. اختر باقة لمتابعة التوظيف.',
    noPlan: 'لا توجد باقة فعّالة',
    note: 'يفعّل فريق موظّف الترقية خلال يوم عمل واحد. لن يتم تحصيل أي مبلغ قبل تأكيدك.',
    unlimited: 'غير محدود',
  },
}

export function BillingOverview({ summary }: { summary: BillingSummary }) {
  const { lang } = useI18n()
  const copy = COPY[lang]

  return (
    <div className="space-y-6">
      <div className="rounded-[22px] bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">{copy.eyebrow}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-semibold tracking-tight text-el-black">{copy.title[summary.audience]}</h1>
            <p className="mt-1 text-[15px] text-el-dark-gray">
              {summary.planName ? summary.planName[lang] : copy.noPlan}
            </p>
          </div>
          {summary.trialDaysLeft ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[12.5px] font-semibold text-emerald-800 ring-1 ring-emerald-600/15">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.trial(summary.trialDaysLeft)}
            </span>
          ) : null}
        </div>
        {summary.status === 'expired' && summary.audience === 'company' ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900 ring-1 ring-amber-600/20">{copy.expired}</p>
        ) : null}
        {summary.usage.length ? (
          <div className="mt-5 grid max-w-2xl gap-5 sm:grid-cols-2">
            {summary.usage.map((meter) => (
              <div key={meter.label.en}>
                <div className="flex justify-between text-[12.5px] text-el-dark-gray">
                  <span>{meter.label[lang]}</span>
                  <span className="font-semibold text-el-black">
                    {meter.used} / {meter.limit ?? copy.unlimited}
                  </span>
                </div>
                {meter.limit ? (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-el-light-gray">
                    <div
                      className="h-full rounded-full bg-el-black"
                      style={{ width: `${Math.min(100, (meter.used / meter.limit) * 100)}%` }}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <PlanGrid
        audience={summary.audience}
        lang={lang}
        mode="billing"
        currentPlanId={summary.status === 'expired' ? null : summary.planId}
        requestedPlanId={summary.requestedPlanId}
      />

      <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-el-warm-gray">
        <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
        {copy.note}
      </p>
    </div>
  )
}
