'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Briefcase, Building2, MapPin, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { JobWithCompany } from '@/lib/jobs/types'

function salaryLabel(job: JobWithCompany): string | null {
  if (job.salary_min === null && job.salary_max === null) return null
  const format = (value: number) => value.toLocaleString('en-US')
  if (job.salary_min !== null && job.salary_max !== null) {
    return `${job.currency} ${format(job.salary_min)} – ${format(job.salary_max)}`
  }
  if (job.salary_min !== null) return `From ${job.currency} ${format(job.salary_min)}`
  return `Up to ${job.currency} ${format(job.salary_max as number)}`
}

function workModeLabel(mode: JobWithCompany['work_mode']): string {
  if (mode === 'remote') return 'Remote'
  if (mode === 'hybrid') return 'Hybrid'
  return 'On-site'
}

function employmentLabel(type: JobWithCompany['employment_type']): string {
  return type
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function JobsBoard({ jobs }: { jobs: JobWithCompany[] }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return jobs
    return jobs.filter((job) =>
      [job.title, job.companyName, job.location ?? '', job.skills.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    )
  }, [jobs, query])

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-el-warm-gray"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search open roles"
          placeholder="Search by role, company, or skill…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 rounded-xl border-el-border-light bg-white ps-9 text-[14px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-el-border-light bg-el-near-white/60 px-6 py-14 text-center">
          <Briefcase className="mx-auto h-6 w-6 text-el-warm-gray" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-medium text-el-black">
            {jobs.length === 0 ? 'No open roles yet.' : 'No roles match your search.'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-el-dark-gray">
            {jobs.length === 0
              ? 'Approved companies will appear here as soon as they publish their first role.'
              : 'Try a different keyword or clear the search.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((job) => {
            const salary = salaryLabel(job)
            return (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="group flex flex-col rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-el-black/25"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[16px] font-semibold text-el-black">
                      {job.title}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-el-dark-gray">
                      <Building2 className="h-3.5 w-3.5 text-el-warm-gray" aria-hidden="true" />
                      {job.companyName}
                    </p>
                  </div>
                  <ArrowRight
                    className="mt-1 h-4 w-4 flex-shrink-0 text-el-warm-gray transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-el-dark-gray">
                  {job.location ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-el-near-white px-2.5 py-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {job.location}
                    </span>
                  ) : null}
                  <span className="rounded-full bg-el-near-white px-2.5 py-1">
                    {workModeLabel(job.work_mode)}
                  </span>
                  <span className="rounded-full bg-el-near-white px-2.5 py-1">
                    {employmentLabel(job.employment_type)}
                  </span>
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                  <p className="text-[13px] font-medium text-el-black">
                    {salary ?? 'Salary not disclosed'}
                  </p>
                  <p className="text-[11px] text-el-warm-gray">
                    {job.skills.length > 0 ? `${job.skills.length} skills listed` : ''}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
