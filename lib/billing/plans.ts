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
  /** Candidate practice interviews per calendar month. null = unlimited. */
  practiceInterviewsPerMonth: number | null
  /** Jobs a company can publish to the job board per calendar month. null = unlimited. */
  jobPostsPerMonth: number | null
  /** AI interviews a company's applicants can take per calendar month. null = unlimited. */
  companyInterviewsPerMonth: number | null
  /** The company can name and configure its interviewer (voice, language, tone, focus). */
  brandInterviewer: boolean
  /** The company can edit its interviewer's full workflow (persona, playbook). */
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

const CANDIDATE_LIMITS = {
  jobPostsPerMonth: 0,
  companyInterviewsPerMonth: 0,
  brandInterviewer: false,
  customInterviewer: false,
} as const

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
        '3 AI practice interviews every month',
        'CV matcher, skills explorer and tracker',
        'Labour-rights assistant',
      ],
      ar: [
        'لوحة الوظائف والتقديم بنقرة واحدة',
        '٣ مقابلات تدريبية بالذكاء الاصطناعي شهرياً',
        'مطابقة السيرة الذاتية، المهارات، ومتتبع الطلبات',
        'مساعد حقوق العمل',
      ],
    },
    limits: { practiceInterviewsPerMonth: 3, ...CANDIDATE_LIMITS },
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
        'Unlimited AI practice interviews',
        'Scored reports with strengths and gaps',
        'Interview prep, cover letters and salary benchmarks',
      ],
      ar: [
        'كل ما في الباقة المجانية',
        'مقابلات تدريبية غير محدودة',
        'تقارير مع تقييم ونقاط القوة والضعف',
        'التحضير للمقابلات، رسائل التغطية، ومقارنة الرواتب',
      ],
    },
    limits: { practiceInterviewsPerMonth: null, ...CANDIDATE_LIMITS },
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
        'Up to 10 job posts per month',
        '50 AI interviews per month',
        'Name your interviewer, pick its voice, language and tone',
        'Scored reports, transcripts and applicant pipeline',
      ],
      ar: [
        'حتى ١٠ إعلانات وظائف شهرياً',
        '٥٠ مقابلة بالذكاء الاصطناعي شهرياً',
        'سمِّ المحاور واختر صوته ولغته وأسلوبه',
        'تقارير مع تقييم، النص الكامل، ومسار المتقدمين',
      ],
    },
    limits: {
      practiceInterviewsPerMonth: 0,
      jobPostsPerMonth: 10,
      companyInterviewsPerMonth: 50,
      brandInterviewer: true,
      customInterviewer: false,
    },
  },
  {
    id: 'company_growth',
    audience: 'company',
    name: { en: 'Growth', ar: 'النمو' },
    tagline: { en: 'An interviewer tuned to your hiring bar.', ar: 'محاور مضبوط على معايير التوظيف لديك.' },
    priceMonthly: 149,
    trialDays: TRIAL_DAYS,
    highlighted: true,
    features: {
      en: [
        'Up to 50 job posts per month',
        '300 AI interviews per month',
        'Edit the interview workflow: persona, questions, playbook',
        'Everything in Starter',
      ],
      ar: [
        'حتى ٥٠ إعلان وظيفة شهرياً',
        '٣٠٠ مقابلة بالذكاء الاصطناعي شهرياً',
        'تعديل سير المقابلة: الشخصية، الأسئلة، ودليل التقييم',
        'كل ما في باقة البداية',
      ],
    },
    limits: {
      practiceInterviewsPerMonth: 0,
      jobPostsPerMonth: 50,
      companyInterviewsPerMonth: 300,
      brandInterviewer: true,
      customInterviewer: true,
    },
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
        'Unlimited job posts',
        'Unlimited AI interviews',
        'API workflow nodes to your ATS or HR system',
        'Workflows built with the Muwaazaf team, priority support',
      ],
      ar: [
        'إعلانات وظائف غير محدودة',
        'مقابلات غير محدودة',
        'ربط سير العمل بأنظمة الموارد البشرية عبر API',
        'سير عمل يبنيه فريق موظّف معك، ودعم ذو أولوية',
      ],
    },
    limits: {
      practiceInterviewsPerMonth: 0,
      jobPostsPerMonth: null,
      companyInterviewsPerMonth: null,
      brandInterviewer: true,
      customInterviewer: true,
    },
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

const NO_ACCESS: PlanLimits = {
  practiceInterviewsPerMonth: 0,
  jobPostsPerMonth: 0,
  companyInterviewsPerMonth: 0,
  brandInterviewer: false,
  customInterviewer: false,
}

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
