'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { plansFor, type Audience, type Plan } from '@/lib/billing/plans'
import { cn } from '@/lib/utils'

type Lang = 'en' | 'ar'

const COPY = {
  en: {
    month: '/mo',
    free: 'Free',
    custom: "Let's talk",
    trial: (days: number) => `${days}-day free trial`,
    current: 'Current plan',
    requested: 'Upgrade requested',
    request: 'Request this plan',
    start: 'Start free trial',
    getStarted: 'Get started',
    contact: 'Contact sales',
    popular: 'Most popular',
  },
  ar: {
    month: '/شهرياً',
    free: 'مجاني',
    custom: 'تواصل معنا',
    trial: (days: number) => `تجربة مجانية ${days} يوماً`,
    current: 'باقتك الحالية',
    requested: 'تم طلب الترقية',
    request: 'اطلب هذه الباقة',
    start: 'ابدأ التجربة المجانية',
    getStarted: 'ابدأ الآن',
    contact: 'تواصل مع المبيعات',
    popular: 'الأكثر اختياراً',
  },
}

function price(plan: Plan, lang: Lang) {
  const copy = COPY[lang]
  if (plan.priceMonthly === null) return <span className="text-[28px] font-semibold tracking-tight">{copy.custom}</span>
  if (plan.priceMonthly === 0) return <span className="text-[34px] font-semibold tracking-tight">{copy.free}</span>
  return (
    <span className="flex items-baseline gap-1">
      <span className="text-[34px] font-semibold tracking-tight">${plan.priceMonthly}</span>
      <span className="text-[13px] text-el-warm-gray">{copy.month}</span>
    </span>
  )
}

export function PlanGrid({
  audience,
  lang = 'en',
  mode,
  currentPlanId,
  requestedPlanId,
  onRequested,
}: {
  audience: Audience
  lang?: Lang
  mode: 'marketing' | 'billing'
  currentPlanId?: string | null
  requestedPlanId?: string | null
  onRequested?: (planId: string) => void
}) {
  const copy = COPY[lang]
  const plans = plansFor(audience)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [requested, setRequested] = useState<string | null>(requestedPlanId ?? null)

  async function request(planId: string) {
    setBusy(planId)
    setError('')
    try {
      const response = await fetch('/api/billing', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(data.error || 'Could not send the request.')
      setRequested(planId)
      onRequested?.(planId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send the request.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className={cn('grid gap-4', plans.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId
          const isRequested = plan.id === requested
          const signupHref = `/signup${audience === 'company' ? '?type=company' : ''}`
          return (
            <div
              key={plan.id}
              className={cn(
                'relative flex flex-col rounded-[22px] p-6',
                plan.highlighted
                  ? 'bg-el-black text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]'
                  : 'bg-white text-el-black shadow-el-card ring-1 ring-black/[0.04]'
              )}
            >
              {plan.highlighted ? (
                <span className="absolute -top-3 start-6 rounded-full bg-emerald-400 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-el-black">
                  {copy.popular}
                </span>
              ) : null}
              <p className="text-[15px] font-semibold">{plan.name[lang]}</p>
              <p className={cn('mt-1 min-h-[40px] text-[13px] leading-relaxed', plan.highlighted ? 'text-white/70' : 'text-el-dark-gray')}>
                {plan.tagline[lang]}
              </p>
              <div className="mt-4">{price(plan, lang)}</div>
              {plan.trialDays > 0 ? (
                <p className={cn('mt-1 text-[12px] font-medium', plan.highlighted ? 'text-emerald-300' : 'text-emerald-700')}>
                  {copy.trial(plan.trialDays)}
                </p>
              ) : (
                <p className="mt-1 text-[12px]">&nbsp;</p>
              )}
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features[lang].map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[13px] leading-snug">
                    <Check className={cn('mt-0.5 h-4 w-4 flex-shrink-0', plan.highlighted ? 'text-emerald-300' : 'text-emerald-600')} aria-hidden="true" />
                    <span className={plan.highlighted ? 'text-white/90' : 'text-el-dark-gray'}>{feature}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                {mode === 'marketing' ? (
                  <Link
                    href={signupHref}
                    className={cn(
                      'inline-flex h-11 w-full items-center justify-center rounded-full text-[13.5px] font-semibold transition-colors',
                      plan.highlighted ? 'bg-white text-el-black hover:bg-white/90' : 'bg-el-black text-white hover:bg-el-dark-gray'
                    )}
                  >
                    {plan.priceMonthly === null ? copy.contact : plan.trialDays > 0 ? copy.start : copy.getStarted}
                  </Link>
                ) : isCurrent ? (
                  <span className={cn('inline-flex h-11 w-full items-center justify-center rounded-full text-[13px] font-semibold ring-1', plan.highlighted ? 'ring-white/30' : 'ring-el-border-light')}>
                    {copy.current}
                  </span>
                ) : plan.priceMonthly === 0 ? null : (
                  <button
                    type="button"
                    disabled={busy !== null || isRequested}
                    onClick={() => request(plan.id)}
                    className={cn(
                      'inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold transition-colors disabled:opacity-70',
                      plan.highlighted ? 'bg-white text-el-black hover:bg-white/90' : 'bg-el-black text-white hover:bg-el-dark-gray'
                    )}
                  >
                    {busy === plan.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {isRequested ? copy.requested : plan.priceMonthly === null ? copy.contact : copy.request}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {error ? <p role="alert" className="text-[13px] text-red-600">{error}</p> : null}
    </div>
  )
}
