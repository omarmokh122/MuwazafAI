'use client'

import { useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileSearch,
  FolderOpen,
  GraduationCap,
  LineChart,
  ListTodo,
  Mic,
  PlayCircle,
  Scale,
  Sparkles,
  Target,
  TriangleAlert,
  Workflow,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import { useUserProfile } from '@/lib/store/user-profile'
import { useInterviewStore } from '@/lib/store/interview-store'
import { useI18n } from '@/components/providers/language-provider'
import { useAdminStatus } from '@/components/providers/admin-status'
import { interpolate, statusLabel, type Dictionary, type StatusKey } from '@/lib/i18n/dictionary'

type JobStatus = StatusKey

type JobApplication = {
  id: string
  company: string
  title: string
  location: string
  status: JobStatus
  date: string
}

const STATUS_ORDER: JobStatus[] = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected']
const STATUS_COLORS: Record<JobStatus, string> = {
  Saved: '#94a3b8',
  Applied: '#3b82f6',
  Interviewing: '#f59e0b',
  Offer: '#10b981',
  Rejected: '#ef4444',
}

type HomeKey = keyof Dictionary['home']

const TOOLS: Array<{
  titleKey: HomeKey
  descKey: HomeKey
  href: string
  icon: typeof ListTodo
}> = [
  { titleKey: 'toolAvatar', descKey: 'toolAvatarDesc', href: '/interview-avatar', icon: Mic },
  { titleKey: 'toolTracker', descKey: 'toolTrackerDesc', href: '/tracker', icon: ListTodo },
  { titleKey: 'toolScout', descKey: 'toolScoutDesc', href: '/scout', icon: FileSearch },
  { titleKey: 'toolSkillsets', descKey: 'toolSkillsetsDesc', href: '/skillsets', icon: PlayCircle },
  { titleKey: 'toolInterview', descKey: 'toolInterviewDesc', href: '/interview-prep', icon: Target },
  { titleKey: 'toolApplication', descKey: 'toolApplicationDesc', href: '/application', icon: Briefcase },
  { titleKey: 'toolRights', descKey: 'toolRightsDesc', href: '/rights', icon: Scale },
  { titleKey: 'toolBenchmark', descKey: 'toolBenchmarkDesc', href: '/benchmark', icon: LineChart },
  { titleKey: 'toolResources', descKey: 'toolResourcesDesc', href: '/resources', icon: FolderOpen },
]

function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === 'string' && STATUS_ORDER.includes(value as JobStatus)
}

function readJobs(): JobApplication[] {
  try {
    const raw = window.localStorage.getItem('muwaazaf_tracker_jobs')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (job): job is JobApplication =>
        job &&
        typeof job.id === 'string' &&
        typeof job.company === 'string' &&
        typeof job.title === 'string' &&
        isJobStatus(job.status)
    )
  } catch {
    return []
  }
}

function daysSince(value: string): number {
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return 0
  return Math.floor((Date.now() - time) / 86_400_000)
}

const subscribeToNothing = () => () => {}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
}

export default function DashboardHome() {
  const { fullName, targetRole, field, cvText } = useUserProfile()
  const { matching, gaps } = useInterviewStore()
  const { t, lang } = useI18n()
  const { isAdmin } = useAdminStatus()
  const reduceMotion = useReducedMotion()
  const isLoaded = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
  const jobs = useMemo(() => (isLoaded ? readJobs() : []), [isLoaded])

  const stats = useMemo(() => {
    const byStatus = STATUS_ORDER.map((status) => ({
      status,
      count: jobs.filter((job) => job.status === status).length,
    }))
    const interviews = jobs.filter((job) => job.status === 'Interviewing').length
    const offers = jobs.filter((job) => job.status === 'Offer').length
    const stale = jobs.filter((job) => job.status === 'Applied' && daysSince(job.date) >= 14).length
    return { byStatus, interviews, offers, stale, total: jobs.length }
  }, [jobs])

  const firstName = (fullName || '').trim().split(/\s+/)[0]
  const hasCv = Boolean(cvText.trim())

  const hour = new Date().getHours()
  const greetingText =
    hour < 12 ? t.home.greetingMorning : hour < 18 ? t.home.greetingAfternoon : t.home.greetingEvening
  const greeting = firstName
    ? `${greetingText}${lang === 'ar' ? `، ${firstName}` : `, ${firstName}`}.`
    : `${greetingText}.`

  const subtitle = targetRole
    ? interpolate(field ? t.home.tunedForField : t.home.tunedFor, {
        role: targetRole,
        field: field || '',
      })
    : t.home.setTarget

  const chartData = stats.byStatus.map((entry) => ({
    label: statusLabel(t, entry.status),
    count: entry.count,
    status: entry.status,
  }))

  const nextActions = [
    hasCv
      ? {
          title: t.home.actionCvRun,
          description: t.home.actionCvRunDesc,
          href: '/scout',
          icon: FileSearch,
          done: true,
        }
      : {
          title: t.home.actionCvAdd,
          description: t.home.actionCvAddDesc,
          href: '/profile',
          icon: Sparkles,
          done: false,
        },
    jobs.length
      ? {
          title: t.home.actionTrackReview,
          description: interpolate(t.home.actionTrackDesc, { count: jobs.length }),
          href: '/tracker',
          icon: ListTodo,
          done: true,
        }
      : {
          title: t.home.actionTrackFirst,
          description: t.home.actionTrackNoneDesc,
          href: '/tracker',
          icon: ListTodo,
          done: false,
        },
    matching.length || gaps.length
      ? {
          title: t.home.actionPrepGaps,
          description: interpolate(t.home.actionPrepGapsDesc, { count: gaps.length }),
          href: '/interview-prep',
          icon: GraduationCap,
          done: matching.length > 0 && gaps.length === 0,
        }
      : {
          title: t.home.actionPrepNew,
          description: t.home.actionPrepNewDesc,
          href: '/interview-prep',
          icon: GraduationCap,
          done: false,
        },
  ]

  const statCards = [
    {
      label: t.home.statTracked,
      value: stats.total,
      hint: stats.total ? t.home.hintTrackedAll : t.home.hintTrackedNone,
      icon: Briefcase,
    },
    {
      label: t.home.statInterviews,
      value: stats.interviews,
      hint: stats.interviews ? t.home.hintInterviews : t.home.hintInterviewsNone,
      icon: CheckCircle2,
    },
    {
      label: t.home.statOffers,
      value: stats.offers,
      hint: stats.offers ? t.home.hintOffers : t.home.hintOffersNone,
      icon: Target,
    },
    {
      label: t.home.statStale,
      value: stats.stale,
      hint: stats.stale ? t.home.hintStaleMany : t.home.hintStaleNone,
      icon: Clock,
    },
  ]

  const featured = isAdmin
    ? {
        title: t.home.studioTitle,
        description: t.home.studioDesc,
        chips: t.home.studioChips,
        cta: t.home.studioCta,
        href: '/studio',
        icon: Workflow,
      }
    : {
        title: t.home.avatarTitle,
        description: t.home.avatarDesc,
        chips: t.home.avatarChips,
        cta: t.home.avatarCta,
        href: '/interview-avatar',
        icon: Mic,
      }

  const FeaturedIcon = featured.icon

  return (
    <div className="space-y-6 pb-12">
      {/* Hero */}
      <motion.section
        variants={fadeUp}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative overflow-hidden rounded-[24px] bg-[#0b0b0c] px-6 py-8 text-white md:px-9 md:py-9"
      >
        <div className="aurora pointer-events-none absolute -end-24 -top-32 h-[420px] w-[420px]" aria-hidden="true" />
        <div className="bg-grid-fade pointer-events-none absolute inset-0 opacity-[0.14]" aria-hidden="true" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
              {isLoaded
                ? new Date().toLocaleDateString(lang === 'ar' ? 'ar-LB' : 'en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })
                : t.home.dateFallback}
            </p>
            <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.02em] text-white md:text-[36px]">
              {greeting}
            </h1>
            <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-white/65">{subtitle}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Button
                asChild
                className="h-11 rounded-xl bg-white px-5 text-[13px] font-semibold text-el-black shadow-none hover:bg-white/90"
              >
                <Link href="/scout">
                  {t.home.matchJob}
                  <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-xl border-white/20 bg-white/[0.04] px-5 text-[13px] font-medium text-white shadow-none hover:bg-white/10 hover:text-white"
              >
                <Link href={isAdmin ? '/studio' : '/interview-avatar'}>
                  {isAdmin ? (
                    <Workflow className="me-2 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="me-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {isAdmin ? t.home.openStudio : t.home.openAvatar}
                </Link>
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[11px] text-white/65">
                {hasCv ? t.home.cvReady : t.home.cvMissing}
              </span>
              <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[11px] text-white/65">
                {jobs.length
                  ? interpolate(t.home.trackedCount, { count: jobs.length })
                  : t.home.nothingTracked}
              </span>
            </div>
          </div>
          <div className="relative hidden md:block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
              <Image
                src="/images/dashboard-hero.jpg"
                alt=""
                width={1536}
                height={1024}
                priority
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0c]/70 via-transparent to-transparent" />
            </div>
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.45 }}
              className="absolute bottom-3 start-3 flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              {isAdmin ? t.home.studioTitle : t.nav.interviewAvatar}
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Stats */}
      <section aria-label={t.home.statsLabel} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            variants={fadeUp}
            initial={reduceMotion ? false : 'hidden'}
            animate="show"
            transition={{ duration: 0.4, ease: 'easeOut', delay: 0.06 * index }}
            className="card-lift rounded-2xl bg-el-white p-5 shadow-el-card ring-1 ring-black/[0.03]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
                {stat.label}
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-el-near-white text-el-dark-gray">
                <stat.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-[30px] font-semibold leading-none tracking-tight text-el-black tabular-nums">
              {isLoaded ? stat.value : '—'}
            </p>
            <p className="mt-2 text-[12px] text-el-dark-gray">{stat.hint}</p>
          </motion.div>
        ))}
      </section>

      {/* Toolkit */}
      <motion.section
        variants={fadeUp}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.18 }}
        aria-label={t.home.toolkitTitle}
      >
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-el-black">{t.home.toolkitTitle}</h2>
            <p className="text-[12.5px] text-el-warm-gray">{t.home.toolkitSubtitle}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <motion.div
            whileHover={reduceMotion ? undefined : { y: -2 }}
            className="relative overflow-hidden rounded-2xl bg-[#101012] p-5 text-white shadow-el-card sm:col-span-2 xl:col-span-3"
          >
            <div className="aurora pointer-events-none absolute -end-16 -top-24 h-72 w-72" aria-hidden="true" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                    <FeaturedIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-[16px] font-semibold text-white">{featured.title}</h3>
                  <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-300">
                    {t.nav.newBadge}
                  </span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-white/60">{featured.description}</p>
                <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">
                  {featured.chips}
                </p>
              </div>
              <div className="flex items-center gap-5">
                <svg viewBox="0 0 220 120" className="hidden h-[92px] w-[170px] sm:block" aria-hidden="true">
                  <path className="network-edge" d="M30 60 L100 28 L170 60 L100 94 Z" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                  <path d="M100 28 L100 94" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                  <circle cx="30" cy="60" r="7" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                  <circle cx="100" cy="28" r="7" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                  <circle cx="170" cy="60" r="7" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                  <circle cx="100" cy="94" r="7" fill="rgba(110,231,183,0.35)" stroke="rgba(110,231,183,0.9)" strokeWidth="1" />
                </svg>
                <Button
                  asChild
                  className="h-10 rounded-xl bg-white px-4 text-[12.5px] font-semibold text-el-black shadow-none hover:bg-white/90"
                >
                  <Link href={featured.href}>
                    {featured.cta}
                    <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>

          {TOOLS.map((tool) => (
            <motion.div key={tool.href} whileHover={reduceMotion ? undefined : { y: -2 }}>
              <Link
                href={tool.href}
                className="group flex h-full items-start gap-3 rounded-2xl bg-el-white p-4 shadow-el-card ring-1 ring-black/[0.03] transition-shadow hover:shadow-el-card-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-el-black/25"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-el-near-white text-el-dark-gray transition-colors group-hover:bg-el-black group-hover:text-white">
                  <tool.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13.5px] font-semibold text-el-black">{t.home[tool.titleKey]}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-el-warm-gray transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5 rtl:group-hover:translate-y-0.5" aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-el-dark-gray">
                    {t.home[tool.descKey]}
                  </span>
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Pipeline + actions */}
      <div className="grid gap-4 lg:grid-cols-5">
        <motion.section
          variants={fadeUp}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.24 }}
          className="rounded-2xl bg-el-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-3"
        >
          <div className="pb-1">
            <h2 className="text-[16px] font-semibold text-el-black">{t.home.pipelineTitle}</h2>
            <p className="text-[12.5px] text-el-warm-gray">{t.home.pipelineDesc}</p>
          </div>
          {isLoaded && stats.total === 0 ? (
            <div className="mt-3 flex h-[248px] flex-col items-center justify-center rounded-xl border border-dashed border-el-border-light bg-el-near-white/60 px-6 text-center">
              <Briefcase className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
              <p className="mt-3 text-[14px] font-medium text-el-black">{t.home.noApps}</p>
              <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-el-dark-gray">{t.home.noAppsDesc}</p>
              <Button
                asChild
                className="mt-4 h-9 rounded-lg bg-el-black px-4 text-[12px] font-semibold text-white shadow-none hover:bg-el-dark-gray"
              >
                <Link href="/tracker">{t.home.openTracker}</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-2 h-[248px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#78716c', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#a8a29e', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#fafaf9' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e7e5e4',
                      boxShadow: '0 8px 24px -12px rgba(0,0,0,0.15)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name={t.home.rolesChart} radius={[6, 6, 0, 0]} barSize={32}>
                    {chartData.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.section>

        <motion.section
          variants={fadeUp}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.3 }}
          className="rounded-2xl bg-el-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-2"
        >
          <div className="pb-1">
            <h2 className="text-[16px] font-semibold text-el-black">{t.home.actionsTitle}</h2>
            <p className="text-[12.5px] text-el-warm-gray">{t.home.actionsDesc}</p>
          </div>
          <div className="mt-2 space-y-1">
            {nextActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="group flex items-start gap-3 rounded-xl border border-transparent px-2.5 py-2.5 transition-colors hover:border-el-border-light hover:bg-el-near-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-el-black/20"
              >
                <span
                  className={
                    action.done
                      ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600'
                      : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-el-light-gray text-el-dark-gray'
                  }
                >
                  <action.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-el-black">{action.title}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-el-warm-gray transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-el-dark-gray">
                    {action.description}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </motion.section>
      </div>

      {/* Skill readiness */}
      <motion.section
        variants={fadeUp}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.36 }}
        className="rounded-2xl bg-el-white p-5 shadow-el-card ring-1 ring-black/[0.03]"
      >
        <div className="pb-1">
          <h2 className="text-[16px] font-semibold text-el-black">{t.home.skillTitle}</h2>
          <p className="text-[12.5px] text-el-warm-gray">{t.home.skillDesc}</p>
        </div>
        {matching.length === 0 && gaps.length === 0 ? (
          <div className="mt-3 flex flex-col items-start gap-3 rounded-xl bg-el-near-white/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <TriangleAlert className="h-5 w-5 text-el-warm-gray" aria-hidden="true" />
              <p className="text-[13px] text-el-dark-gray">{t.home.skillEmpty}</p>
            </div>
            <Button
              asChild
              variant="outline"
              className="h-9 rounded-lg border-el-border-light bg-white px-4 text-[12px] font-medium text-el-black shadow-none hover:bg-el-near-white"
            >
              <Link href="/scout">{t.home.startMatch}</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
                {t.home.strengths}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matching.length ? (
                  matching.slice(0, 10).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-el-warm-gray">{t.home.noneRecorded}</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700">
                {t.home.gaps}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {gaps.length ? (
                  gaps.slice(0, 10).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-el-warm-gray">{t.home.noGaps}</span>
                )}
              </div>
            </div>
          </div>
        )}
      </motion.section>
    </div>
  )
}
