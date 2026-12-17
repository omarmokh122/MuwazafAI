// Single source of truth for Muwaazaf plans, prices and limits.
// Prices are display values in USD; there is no payment provider yet, so the
// platform admin activates plans and users request upgrades from /billing.

export type Audience = 'candidate' | 'company'

export type PlanId =
  | 'candidate_free'
  | 'candidate_pro'
  | 'company_starter'
  | 'company_growth'
  | 'company_enterprise'

export type SubscriptionStatus = 'trialing' | 'active' | 'expired' | 'canceled'

export type PlanLimits = {
  /** Completed Nadia interviews per calendar month. null = unlimited. */
  interviewsPerMonth: number | null
  /** Jobs that can be open on the job board at once. null = unlimited. */
  openJobs: number | null
  /** The company can edit its own interviewer workflow. */
  customInterviewer: boolean
}

export type Plan = {
  id: PlanId
  audience: Audience
  name: { en: string; ar: string }
  tagline: { en: string; ar: string }
  /** Monthly price in USD; null means "talk to us". */
  priceMonthly: number | null
  trialDays: number
  highlighted?: boolean
  features: { en: string[]; ar: string[] }
  limits: PlanLimits
}

export const TRIAL_DAYS = 14

export const PLANS: Plan[] = [
  {
    id: 'candidate_free',
    audience: 'candidate',
    name: { en: 'Free', ar: 'مجاني' },
    tagline: { en: 'Everything you need to start applying.', ar: 'كل ما تحتاجه لتبدأ التقديم.' },
    priceMonthly: 0,
    trialDays: 0,
    features: {
      en: [
        'Job board and one-click applications',
        '3 interviews with Nadia every month',
        'CV matcher, skills explorer and tracker',
        'Labour-rights assistant',
      ],
      ar: [
        'لوحة الوظائف والتقديم بنقرة واحدة',
        '٣ مقابلات مع نادية شهرياً',
        'مطابقة السيرة الذاتية، المهارات، ومتتبع الطلبات',
        'مساعد حقوق العمل',
      ],
    },
    limits: { interviewsPerMonth: 3, openJobs: 0, customInterviewer: false },
  },
  {
    id: 'candidate_pro',
    audience: 'candidate',
    name: { en: 'Pro', ar: 'برو' },
    tagline: { en: 'Unlimited practice until you land the offer.', ar: 'تدريب غير محدود حتى تحصل على العرض.' },
    priceMonthly: 9,
    trialDays: TRIAL_DAYS,
    highlighted: true,
    features: {
      en: [
        'Everything in Free',
        'Unlimited interviews with Nadia',
        'Scored reports with strengths and gaps',
        'Interview prep, cover letters and salary benchmarks',
      ],
      ar: [
        'كل ما في الباقة المجانية',
        'مقابلات غير محدودة مع نادية',
        'تقارير مع تقييم ونقاط القوة والضعف',
        'التحضير للمقابلات، رسائل التغطية، ومقارنة الرواتب',
      ],
    },
    limits: { interviewsPerMonth: null, openJobs: 0, customInterviewer: false },
  },
  {
    id: 'company_starter',
    audience: 'company',
    name: { en: 'Starter', ar: 'البداية' },
    tagline: { en: 'For small teams hiring now and then.', ar: 'للفرق الصغيرة التي توظّف من وقت لآخر.' },
    priceMonthly: 49,
    trialDays: 0,
    features: {
      en: [
        '3 open jobs on the Muwaazaf job board',
        'Nadia screens every applicant by video',
        'Scored interview reports and transcripts',
        'Applicant pipeline',
      ],
      ar: [
        '٣ وظائف مفتوحة على لوحة وظائف موظّف',
        'نادية تقابل كل متقدم بالفيديو',
        'تقارير المقابلات مع التقييم والنص الكامل',
        'مسار المتقدمين',
      ],
    },
    limits: { interviewsPerMonth: null, openJobs: 3, customInterviewer: false },
  },
  {
    id: 'company_growth',
    audience: 'company',
    name: { en: 'Growth', ar: 'النمو' },
    tagline: { en: 'Your own AI interviewer, tuned to your hiring bar.', ar: 'محاور ذكي خاص بشركتك وفق معاييرك.' },
    priceMonthly: 149,
    trialDays: TRIAL_DAYS,
    highlighted: true,
    features: {
      en: [
        '15 open jobs',
        'Custom interviewer: persona, questions and playbook',
        'Edit the interview workflow yourself',
        'Everything in Starter',
      ],
      ar: [
        '١٥ وظيفة مفتوحة',
        'محاور مخصص: الشخصية، الأسئلة، ودليل المقابلة',
        'تعديل سير عمل المقابلة بنفسك',
        'كل ما في باقة البداية',
      ],
    },
    limits: { interviewsPerMonth: null, openJobs: 15, customInterviewer: true },
  },
  {
    id: 'company_enterprise',
    audience: 'company',
    name: { en: 'Enterprise', ar: 'المؤسسات' },
    tagline: { en: 'High-volume hiring with integrations.', ar: 'توظيف بأعداد كبيرة مع تكاملات.' },
    priceMonthly: null,
    trialDays: 0,
    features: {
      en: [
        'Unlimited open jobs',
        'Interview workflows built with the Muwaazaf team',
        'API workflow nodes to your ATS or HR system',
        'Priority support',
      ],
      ar: [
        'وظائف مفتوحة غير محدودة',
        'سير عمل مقابلات يبنيه فريق موظّف معك',
        'ربط سير العمل بأنظمة الموارد البشرية عبر API',
        'دعم ذو أولوية',
      ],
    },
    limits: { interviewsPerMonth: null, openJobs: null, customInterviewer: true },
  },
]

export function getPlan(id: string | null | undefined): Plan | undefined {
  return PLANS.find((plan) => plan.id === id)
}

export function plansFor(audience: Audience): Plan[] {
  return PLANS.filter((plan) => plan.audience === audience)
}

/** The plan an account falls back to when a trial or paid period ends. */
export function fallbackPlan(audience: Audience): Plan | null {
  return audience === 'candidate' ? (getPlan('candidate_free') ?? null) : null
}

export type SubscriptionRecord = {
  userId: string
  audience: Audience
  plan: PlanId
  status: SubscriptionStatus
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  requestedPlan: PlanId | null
  requestedAt: string | null
}

export type Entitlement = {
  audience: Audience
  /** The plan whose limits apply right now, or null when nothing is active. */
  plan: Plan | null
  /** The plan on record, even if its trial or period has ended. */
  planOnRecord: Plan | null
  status: SubscriptionStatus | 'none'
  trialDaysLeft: number | null
  requestedPlan: Plan | null
  limits: PlanLimits
}

const NO_ACCESS: PlanLimits = { interviewsPerMonth: 0, openJobs: 0, customInterviewer: false }

export function resolveEntitlement(
  audience: Audience,
  subscription: SubscriptionRecord | null,
  now = Date.now()
): Entitlement {
  const fallback = fallbackPlan(audience)
  const planOnRecord = getPlan(subscription?.plan) ?? null
  const requestedPlan = getPlan(subscription?.requestedPlan) ?? null

  let status: Entitlement['status'] = subscription?.status ?? 'none'
  let trialDaysLeft: number | null = null

  if (subscription?.status === 'trialing') {
    const ends = subscription.trialEndsAt ? Date.parse(subscription.trialEndsAt) : NaN
    if (Number.isFinite(ends) && ends > now) {
      trialDaysLeft = Math.max(1, Math.ceil((ends - now) / 86_400_000))
    } else {
      status = 'expired'
    }
  }

  if (subscription?.status === 'active' && subscription.currentPeriodEnd) {
    const ends = Date.parse(subscription.currentPeriodEnd)
    if (Number.isFinite(ends) && ends <= now) status = 'expired'
  }

  const live =
    (status === 'trialing' || status === 'active') && planOnRecord?.audience === audience
      ? planOnRecord
      : null
  const plan = live ?? fallback

  return {
    audience,
    plan,
    planOnRecord,
    status,
    trialDaysLeft,
    requestedPlan,
    limits: plan?.limits ?? NO_ACCESS,
  }
}
