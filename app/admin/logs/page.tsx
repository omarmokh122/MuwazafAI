import Link from 'next/link'
import { Activity, Bot, Briefcase, Building2, ClipboardList, FileCheck2 } from 'lucide-react'
import { getAdminState } from '@/lib/auth/admin'
import { loadActivity, type ActivityKind } from '@/lib/admin/activity'
import { isKvConfigured } from '@/lib/kv/redis'
import { isReportsStoreConfigured } from '@/lib/interviews/store'
import { isSupabaseConfigured } from '@/lib/security/session'

const KIND_META: Record<
  ActivityKind,
  { icon: typeof Activity; chip: string; label: string }
> = {
  interview: { icon: ClipboardList, chip: 'bg-[#f0eafc] text-[#5b2d91]', label: 'Interview' },
  company: { icon: Building2, chip: 'bg-[#e8f0fb] text-[#1d4f91]', label: 'Company' },
  job: { icon: Briefcase, chip: 'bg-[#fdf1e4] text-[#8a4b0f]', label: 'Job' },
  application: { icon: FileCheck2, chip: 'bg-[#e9f6ef] text-[#1d6b45]', label: 'Application' },
  agent: { icon: Bot, chip: 'bg-[#f1eef7] text-[#4b2e83]', label: 'Agent' },
}

function formatWhen(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function health(): Array<{ label: string; ok: boolean; hint: string }> {
  return [
    {
      label: 'Supabase',
      ok: isSupabaseConfigured(),
      hint: isSupabaseConfigured() ? 'Auth and database connected' : 'Set NEXT_PUBLIC_SUPABASE_URL and anon key',
    },
    {
      label: 'Service role',
      ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      hint: process.env.SUPABASE_SERVICE_ROLE_KEY
        ? 'Admin reads and writes available'
        : 'Set SUPABASE_SERVICE_ROLE_KEY',
    },
    {
      label: 'Reports store',
      ok: isReportsStoreConfigured(),
      hint: isReportsStoreConfigured()
        ? 'Interview reports can be saved'
        : 'Apply migration 0003_interview_reports.sql',
    },
    {
      label: 'Redis',
      ok: isKvConfigured(),
      hint: isKvConfigured() ? 'Durable queues active' : 'Optional: Upstash credentials, in-memory fallback',
    },
    {
      label: 'Gemini',
      ok: Boolean(process.env.GEMINI_API_KEY),
      hint: process.env.GEMINI_API_KEY ? 'Interview engine configured' : 'Set GEMINI_API_KEY',
    },
  ]
}

export default async function AdminLogsPage() {
  const admin = await getAdminState()
  const { items, unavailable } = await loadActivity(admin.userId)
  const services = health()

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-medium tracking-tight text-el-black">Activity log</h1>
        <p className="text-[13px] text-el-warm-gray">
          The latest interviews, companies, jobs, applications, and agent runs across the platform.
        </p>
      </div>

      {unavailable.length > 0 && (
        <p className="rounded-[8px] bg-[#fdf6e3] px-4 py-3 text-[12px] text-[#7a5a12]">
          Some sources are unavailable right now ({unavailable.join(', ')}). Apply the missing
          migration or environment variables to fill in the feed.
        </p>
      )}

      <section className="rounded-[10px] bg-el-white p-5 shadow-el-card">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-el-warm-gray">
          Service health
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {services.map((service) => (
            <span
              key={service.label}
              title={service.hint}
              className="inline-flex items-center gap-2 rounded-full border border-el-border-light px-3 py-1.5 text-[12px] text-el-dark-gray"
            >
              <span
                className={`h-2 w-2 rounded-full ${service.ok ? 'bg-[#1d6b45]' : 'bg-[#b3261e]'}`}
              />
              {service.label}
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-[10px] bg-el-white p-5 shadow-el-card">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-el-warm-gray" />
          <p className="text-[15px] font-medium text-el-black">Recent activity</p>
          <span className="ml-auto text-[12px] text-el-warm-gray">{items.length} events</span>
        </div>

        {items.length === 0 ? (
          <p className="mt-4 text-[13px] text-el-warm-gray">
            Nothing recorded yet. Activity appears here as soon as a company registers, a job is
            posted, an application arrives, or an interview is scored.
          </p>
        ) : (
          <ol className="mt-4 space-y-1">
            {items.map((item) => {
              const meta = KIND_META[item.kind]
              const Icon = meta.icon
              const body = (
                <>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.chip}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-el-black">
                      {item.title}
                    </span>
                    <span className="block truncate text-[12px] text-el-warm-gray">
                      {item.detail}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-el-warm-gray">
                    {formatWhen(item.at)}
                  </span>
                </>
              )

              return (
                <li key={item.id}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="flex items-center gap-3 rounded-[8px] px-2 py-2 transition-colors hover:bg-el-near-white"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-2 py-2">{body}</div>
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
