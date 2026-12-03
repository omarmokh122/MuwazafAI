'use client'

import { useEffect, useState } from 'react'
import { Building2, Check, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { CompanyRecord } from '@/lib/jobs/types'

type AdminCompany = CompanyRecord & { ownerEmail: string | null }

const STATUS_STYLES: Record<AdminCompany['status'], string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
}

export function CompaniesReview() {
  const [companies, setCompanies] = useState<AdminCompany[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reviewing, setReviewing] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    fetch('/api/admin/companies', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (cancelled) return
        if (!response.ok) {
          setError(data.error || 'Could not load company profiles.')
          return
        }
        setCompanies((data.companies ?? []) as AdminCompany[])
      })
      .catch(() => {
        if (!cancelled) setError('Could not load company profiles.')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const review = async (companyId: string, action: 'approve' | 'reject') => {
    setReviewing(companyId)
    try {
      const response = await fetch('/api/admin/companies', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId, action }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Could not update this company.')
        return
      }
      setCompanies((current) =>
        current.map((company) =>
          company.id === companyId
            ? {
                ...company,
                status: action === 'approve' ? 'approved' : 'rejected',
              }
            : company
        )
      )
    } finally {
      setReviewing(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-white py-16 text-[13px] text-el-warm-gray shadow-el-card ring-1 ring-black/[0.03]">
        <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
        Loading companies…
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
          {error}
        </p>
      ) : null}

      {companies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-el-border-light bg-white px-6 py-14 text-center shadow-el-card ring-1 ring-black/[0.03]">
          <Building2 className="mx-auto h-6 w-6 text-el-warm-gray" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-medium text-el-black">No company profiles yet.</p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-el-dark-gray">
            Companies appear here after someone submits a profile from the company workspace.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-el-card ring-1 ring-black/[0.03]">
          <div className="divide-y divide-black/[0.05]">
            {companies.map((company) => (
              <div key={company.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-[13.5px] font-semibold text-el-black">
                    {company.name}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_STYLES[company.status]}`}
                    >
                      {company.status}
                    </span>
                  </p>
                  <p className="truncate text-[11.5px] text-el-warm-gray">
                    {[company.industry, company.location, company.ownerEmail]
                      .filter(Boolean)
                      .join(' · ') || 'No details provided'}
                  </p>
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-[11.5px] font-medium text-el-black underline-offset-4 hover:underline"
                    >
                      {company.website}
                    </a>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => review(company.id, 'approve')}
                    disabled={reviewing === company.id || company.status === 'approved'}
                    className="h-8 rounded-lg bg-emerald-600 px-3 text-[11.5px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {reviewing === company.id ? (
                      <Loader2 className="me-1.5 h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="me-1.5 h-3 w-3" aria-hidden="true" />
                    )}
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => review(company.id, 'reject')}
                    disabled={reviewing === company.id || company.status === 'rejected'}
                    className="h-8 rounded-lg border-el-border-light px-3 text-[11.5px] font-medium text-el-dark-gray hover:bg-el-near-white disabled:opacity-50"
                  >
                    <X className="me-1.5 h-3 w-3" aria-hidden="true" />
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
