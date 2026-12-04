import { Search, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { listPlatformUsers } from '@/lib/admin/users'

export const dynamic = 'force-dynamic'

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const search = (q ?? '').trim().slice(0, 120)
  const result = await listPlatformUsers(search || undefined)

  const stats = [
    { label: 'Accounts', value: result.total, icon: Users },
    { label: 'Verified', value: result.verified, icon: UserCheck },
    { label: 'Admins', value: result.admins, icon: ShieldCheck },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            People
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight">User directory</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
            Every account that can sign in to Muwaazaf, with role, provider, and activity. Promote
            admins from the Supabase profiles table or the ADMIN_EMAILS environment variable.
          </p>
        </div>
        <form action="/admin/users" method="get" className="flex w-full max-w-sm items-center gap-2">
          <label htmlFor="user-search" className="sr-only">
            Search accounts
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-el-warm-gray"
              aria-hidden="true"
            />
            <input
              id="user-search"
              name="q"
              defaultValue={search}
              placeholder="Search email, name, or target role"
              className="h-9 w-full rounded-lg border border-el-border-light bg-white ps-9 pe-3 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-el-black/20"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-lg bg-el-black px-3 text-[12px] font-semibold text-white hover:bg-el-dark-gray"
          >
            Search
          </button>
        </form>
      </div>

      {!result.configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800">
          Add SUPABASE_SERVICE_ROLE_KEY in Vercel to read the account directory. See
          docs/portals.md for the exact setup.
        </div>
      ) : null}

      {result.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] leading-relaxed text-red-700">
          The account directory could not be loaded. Check the Supabase service role key and try
          again.
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="User stats">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">
                {stat.label}
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-el-near-white text-el-dark-gray">
                <stat.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums text-el-black">
              {result.configured ? stat.value : '—'}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl bg-white shadow-el-card ring-1 ring-black/[0.03]">
        <div className="flex items-center justify-between border-b border-black/[0.05] px-5 py-3">
          <h2 className="text-[14px] font-semibold text-el-black">
            {search ? `Results for “${search}”` : 'Latest accounts'}
          </h2>
          <span className="text-[11px] text-el-warm-gray">
            {result.users.length} shown{result.total > 200 ? ' · latest 200' : ''}
          </span>
        </div>

        {result.users.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-[13px] font-medium text-el-black">
              {search ? 'No accounts match this search.' : 'No accounts yet.'}
            </p>
            <p className="mt-1 text-[12px] text-el-dark-gray">
              New signups appear here as people join.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-el-near-white text-[10.5px] uppercase tracking-wide text-el-warm-gray">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Account</th>
                    <th className="px-5 py-2.5 font-semibold">Role</th>
                    <th className="px-5 py-2.5 font-semibold">Provider</th>
                    <th className="px-5 py-2.5 font-semibold">Joined</th>
                    <th className="px-5 py-2.5 font-semibold">Last sign-in</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {result.users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-el-black">{user.email}</p>
                        <p className="text-[11px] text-el-warm-gray">
                          {user.name ?? 'No name'}
                          {user.targetRole ? ` · ${user.targetRole}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={
                            user.role === 'admin'
                              ? 'rounded-full bg-[#0b0b0c] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white'
                              : 'rounded-full bg-el-near-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-el-dark-gray'
                          }
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-5 py-3 capitalize text-el-dark-gray">{user.provider}</td>
                      <td className="px-5 py-3 text-el-dark-gray">{formatDate(user.createdAt)}</td>
                      <td className="px-5 py-3 text-el-dark-gray">{formatDate(user.lastSignInAt)}</td>
                      <td className="px-5 py-3">
                        {user.confirmed ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                            Verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-black/[0.05] md:hidden">
              {result.users.map((user) => (
                <div key={user.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-el-black">{user.email}</p>
                      <p className="text-[11px] text-el-warm-gray">
                        {user.name ?? 'No name'} · {user.provider}
                      </p>
                    </div>
                    <span
                      className={
                        user.role === 'admin'
                          ? 'rounded-full bg-[#0b0b0c] px-2 py-0.5 text-[9px] font-semibold uppercase text-white'
                          : 'rounded-full bg-el-near-white px-2 py-0.5 text-[9px] font-semibold uppercase text-el-dark-gray'
                      }
                    >
                      {user.role}
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-el-warm-gray">
                    Joined {formatDate(user.createdAt)} · last seen {formatDate(user.lastSignInAt)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
