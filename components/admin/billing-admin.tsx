'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PLANS, type SubscriptionStatus } from '@/lib/billing/plans'

type Row = {
  userId: string
  audience: 'candidate' | 'company'
  plan: string
  status: SubscriptionStatus
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  requestedPlan: string | null
  requestedAt: string | null
  email: string | null
  fullName: string | null
  companyName: string | null
}

type Draft = { plan: string; status: SubscriptionStatus; months: number }

const STATUSES: SubscriptionStatus[] = ['trialing', 'active', 'expired', 'canceled']

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function BillingAdmin() {
  const [rows, setRows] = useState<Row[]>([])
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'requests' | 'company' | 'candidate'>('all')

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/billing', { credentials: 'same-origin' })
    const data = (await response.json().catch(() => ({}))) as { subscriptions?: Row[]; error?: string }
    if (!response.ok) throw new Error(data.error || 'Could not load subscriptions.')
    return data.subscriptions ?? []
  }, [])

  useEffect(() => {
    let cancelled = false
    load()
      .then((list) => {
        if (cancelled) return
        setRows(list)
        setDrafts(
          Object.fromEntries(
            list.map((row) => [
              row.userId,
              { plan: row.requestedPlan ?? row.plan, status: row.requestedPlan ? 'active' : row.status, months: 1 },
            ])
          )
        )
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load subscriptions.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load])

  async function save(row: Row) {
    const draft = drafts[row.userId]
    if (!draft) return
    setSaving(row.userId)
    setError('')
    try {
      const response = await fetch('/api/admin/billing', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: row.userId,
          plan: draft.plan,
          status: draft.status,
          months: draft.status === 'active' ? draft.months : null,
        }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string; subscription?: Partial<Row> }
      if (!response.ok) throw new Error(data.error || 'Could not save the plan.')
      setRows((current) =>
        current.map((item) => (item.userId === row.userId ? { ...item, ...data.subscription } : item))
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the plan.')
    } finally {
      setSaving(null)
    }
  }

  const visible = rows.filter((row) =>
    filter === 'all' ? true : filter === 'requests' ? Boolean(row.requestedPlan) : row.audience === filter
  )

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-el-dark-gray">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading subscriptions…
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(['all', 'requests', 'company', 'candidate'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`h-8 rounded-full px-3 text-[12px] font-medium ${
              filter === key ? 'bg-el-black text-white' : 'bg-white text-el-dark-gray ring-1 ring-el-border-light'
            }`}
          >
            {key === 'all' ? 'All' : key === 'requests' ? `Upgrade requests (${rows.filter((r) => r.requestedPlan).length})` : key === 'company' ? 'Companies' : 'Candidates'}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-el-card ring-1 ring-black/[0.03]">
        <table className="w-full min-w-[860px] text-left text-[12.5px]">
          <thead className="text-[11px] uppercase tracking-[0.12em] text-el-warm-gray">
            <tr className="border-b border-el-border-light">
              <th className="px-4 py-3 font-semibold">Account</th>
              <th className="px-4 py-3 font-semibold">Current</th>
              <th className="px-4 py-3 font-semibold">Ends</th>
              <th className="px-4 py-3 font-semibold">Set plan</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const draft = drafts[row.userId]
              const options = PLANS.filter((plan) => plan.audience === row.audience)
              return (
                <tr key={row.userId} className="border-b border-el-border-light/70 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-el-black">{row.companyName ?? row.fullName ?? 'Unnamed'}</p>
                    <p className="text-el-warm-gray">{row.email ?? row.userId}</p>
                    <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-el-warm-gray">{row.audience}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-el-black">{PLANS.find((plan) => plan.id === row.plan)?.name.en ?? row.plan}</p>
                    <p className="text-el-warm-gray">{row.status}</p>
                    {row.requestedPlan ? (
                      <p className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                        Requested {PLANS.find((plan) => plan.id === row.requestedPlan)?.name.en}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-el-dark-gray">
                    {row.status === 'trialing' ? formatDate(row.trialEndsAt) : formatDate(row.currentPeriodEnd)}
                  </td>
                  <td className="px-4 py-3">
                    {draft ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Plan"
                          value={draft.plan}
                          onChange={(event) =>
                            setDrafts((current) => ({ ...current, [row.userId]: { ...draft, plan: event.target.value } }))
                          }
                          className="h-8 rounded-lg border border-el-border-light bg-white px-2"
                        >
                          {options.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                              {plan.name.en}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Status"
                          value={draft.status}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [row.userId]: { ...draft, status: event.target.value as SubscriptionStatus },
                            }))
                          }
                          className="h-8 rounded-lg border border-el-border-light bg-white px-2"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                        {draft.status === 'active' ? (
                          <select
                            aria-label="Months"
                            value={draft.months}
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [row.userId]: { ...draft, months: Number(event.target.value) },
                              }))
                            }
                            className="h-8 rounded-lg border border-el-border-light bg-white px-2"
                          >
                            {[1, 3, 6, 12].map((months) => (
                              <option key={months} value={months}>
                                {months} mo
                              </option>
                            ))}
                          </select>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => save(row)}
                      disabled={saving === row.userId}
                      className="inline-flex h-8 items-center rounded-lg bg-el-black px-3 text-[12px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-60"
                    >
                      {saving === row.userId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save'}
                    </button>
                  </td>
                </tr>
              )
            })}
            {visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-el-warm-gray">
                  No accounts in this view.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}
