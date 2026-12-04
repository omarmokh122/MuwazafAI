import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Sparkles,
  Users,
  Workflow,
  XCircle,
} from 'lucide-react'
import { getAdminOverview } from '@/lib/admin/overview'

export const dynamic = 'force-dynamic'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function ServiceRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-black/[0.05] py-2.5 last:border-0">
      <span className="text-[13px] text-el-dark-gray">{label}</span>
      {ok ? (
        <span className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Connected
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-[12px] font-medium text-el-warm-gray">
          <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" /> Not configured
        </span>
      )}
    </div>
  )
}

export default async function AdminOverviewPage() {
  const overview = await getAdminOverview()
  const { agent, studio, avatar, interviews, users, services } = overview

  const stats = [
    {
      label: 'Accounts',
      value: users.total === null ? '—' : String(users.total),
      hint: users.total === null ? 'Needs service role key' : 'Registered users',
      icon: Users,
    },
    {
      label: 'Interview reports',
      value: interviews ? String(interviews.total) : '—',
      hint: interviews
        ? `${interviews.average === null ? 'No scores yet' : `${interviews.average}/100 average`} · ${interviews.last7} this week`
        : 'Apply migration 0003',
      icon: ClipboardList,
    },
    {
      label: 'Studio runs',
      value: String(studio.runs),
      hint: `${studio.failed} failed`,
      icon: Activity,
    },
    {
      label: 'Live agents',
      value: agent.enabled ? '1' : '0',
      hint: agent.enabled
        ? `${avatar.starts} sessions · ${avatar.turns} turns`
        : 'Interview avatar disabled',
      icon: Bot,
    },
  ]

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-[#0b0b0c] px-6 py-7 text-white">
        <div className="aurora pointer-events-none absolute -end-20 -top-24 h-64 w-64" aria-hidden="true" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
          Platform overview
        </p>
        <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight">Everything, at a glance.</h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-white/60">
          Track accounts, agent activity, and the health of every service powering Muwaazaf — then
          tune the agents your users meet.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/admin/agents"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-[12.5px] font-semibold text-[#0b0b0c] hover:bg-white/90"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            Manage agents
          </Link>
          <Link
            href="/admin/companies"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-4 text-[12.5px] font-medium text-white hover:bg-white/10"
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Review companies
          </Link>
          <Link
            href="/admin/interviews"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-4 text-[12.5px] font-medium text-white hover:bg-white/10"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Interview reports
          </Link>
          <Link
            href="/studio"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-4 text-[12.5px] font-medium text-white hover:bg-white/10"
          >
            <Workflow className="h-4 w-4" aria-hidden="true" />
            Open Agent Studio
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Platform stats">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
                {stat.label}
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-el-near-white text-el-dark-gray">
                <stat.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums">
              {stat.value}
            </p>
            <p className="mt-2 text-[12px] text-el-dark-gray">{stat.hint}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold">Recent signups</h2>
              <p className="text-[12.5px] text-el-warm-gray">Newest accounts across every provider.</p>
            </div>
            <Users className="h-4 w-4 text-el-warm-gray" aria-hidden="true" />
          </div>

          {users.recent.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-el-border-light bg-el-near-white/60 px-4 py-8 text-center">
              <p className="text-[13px] font-medium text-el-black">No signups visible yet.</p>
              <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-el-dark-gray">
                {services.serviceRole
                  ? 'New accounts will appear here as people join.'
                  : 'Add SUPABASE_SERVICE_ROLE_KEY in Vercel to read the account directory.'}
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-black/[0.05]">
              {users.recent.map((user) => (
                <div key={user.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-el-near-white text-[11px] font-semibold uppercase text-el-dark-gray">
                    {user.email.slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-el-black">{user.email}</p>
                    <p className="text-[11px] text-el-warm-gray">
                      {user.provider} · joined {formatDate(user.createdAt)}
                    </p>
                  </div>
                  {user.confirmed ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                      Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                      Pending
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-2">
          <h2 className="text-[16px] font-semibold">Services</h2>
          <p className="text-[12.5px] text-el-warm-gray">Live configuration on this deployment.</p>
          <div className="mt-3">
            <ServiceRow label="Gemini AI" ok={services.gemini} />
            <ServiceRow label="Upstash Redis" ok={services.upstash} />
            <ServiceRow label="Supabase service role" ok={services.serviceRole} />
            <ServiceRow label="Elastic logs" ok={services.elastic} />
          </div>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b0b0c] text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold">{agent.name}</h2>
              <p className="text-[12.5px] text-el-warm-gray">{agent.tagline}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-el-warm-gray">
                <span className={agent.enabled ? 'text-emerald-700' : 'text-red-600'}>
                  {agent.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{agent.language === 'ar' ? 'Arabic voice' : 'English voice'}</span>
                <span aria-hidden="true">·</span>
                <span>{agent.maxTurns} turns</span>
                <span aria-hidden="true">·</span>
                <span>Updated {new Date(agent.updatedAt).getTime() > 0 ? formatDate(agent.updatedAt) : 'never'}</span>
              </p>
            </div>
          </div>
          <Link
            href="/admin/agents"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b0b0c] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-el-dark-gray"
          >
            Edit agent
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {!services.serviceRole ? (
        <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-800">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Account tracking and profile roles need SUPABASE_SERVICE_ROLE_KEY set in Vercel. See
          docs/admin-auth-setup.md for the exact steps.
        </p>
      ) : null}
    </div>
  )
}
