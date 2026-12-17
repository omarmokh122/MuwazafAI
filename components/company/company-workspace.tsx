'use client'

import { toast } from 'sonner'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Building2,
  ChevronRight,
  CircleDashed,
  Clock,
  Loader2,
  Plus,
  UserRound,
  Workflow,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ApplicationStatus, CompanyRecord, JobRecord } from '@/lib/jobs/types'
import type { ApplicantView } from '@/lib/jobs/store'

type CompanyJob = JobRecord & { applicationCount: number }
type JobDetailState = { job: JobRecord; applications: ApplicantView[] }

const APPLICATION_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  rejected: 'Rejected',
  offer: 'Offer',
}

const APPLICATION_STYLES: Record<ApplicationStatus, string> = {
  applied: 'bg-slate-100 text-slate-700',
  shortlisted: 'bg-blue-50 text-blue-700',
  interview: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700',
  offer: 'bg-emerald-50 text-emerald-700',
}

const STATUS_STYLES: Record<CompanyRecord['status'], string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
}

const JOB_STATUS_STYLES: Record<JobRecord['status'], string> = {
  draft: 'bg-slate-100 text-slate-700',
  open: 'bg-emerald-50 text-emerald-700',
  closed: 'bg-red-50 text-red-700',
}

const EMPTY_FORM = {
  title: '',
  description: '',
  location: '',
  employmentType: 'full_time',
  workMode: 'onsite',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
  skills: '',
  status: 'open' as 'open' | 'draft',
}

export function CompanyWorkspace({
  company,
  jobs,
}: {
  company: CompanyRecord
  jobs: CompanyJob[]
}) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [createError, setCreateError] = useState('')
  const [isPosting, setIsPosting] = useState(false)

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [detail, setDetail] = useState<JobDetailState | null>(null)
  const [detailError, setDetailError] = useState('')
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [updatingApplication, setUpdatingApplication] = useState<string | null>(null)
  const [isTogglingJob, setIsTogglingJob] = useState(false)
  const [invite, setInvite] = useState<{
    link: string
    email: string | null
    name: string | null
  } | null>(null)
  const [copied, setCopied] = useState(false)

  const canPost = company.status === 'approved'

  const openJob = async (jobId: string) => {
    setSelectedJobId(jobId)
    setDetail(null)
    setDetailError('')
    setInvite(null)
    setCopied(false)
    setIsLoadingDetail(true)

    try {
      const response = await fetch(`/api/company/jobs/${jobId}`, {
        credentials: 'same-origin',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setDetailError(data.error || 'Could not load applicants.')
        return
      }
      setDetail(data as JobDetailState)
    } catch {
      setDetailError('Could not load applicants.')
    } finally {
      setIsLoadingDetail(false)
    }
  }

  const updateApplicationStatus = async (
    applicationId: string,
    status: ApplicationStatus
  ) => {
    setUpdatingApplication(applicationId)
    try {
      const response = await fetch(`/api/company/applications/${applicationId}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) return

      setDetail((current) =>
        current
          ? {
              ...current,
              applications: current.applications.map((application) =>
                application.id === applicationId ? { ...application, status } : application
              ),
            }
          : current
      )
    } finally {
      setUpdatingApplication(null)
    }
  }

  const toggleJobStatus = async (job: JobRecord) => {
    setIsTogglingJob(true)
    try {
      const nextStatus = job.status === 'open' ? 'closed' : 'open'
      const response = await fetch(`/api/company/jobs/${job.id}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string }
        toast.error(data.error || 'Could not change the job status.')
        return
      }

      setDetail((current) =>
        current ? { ...current, job: { ...current.job, status: nextStatus } } : current
      )
      router.refresh()
    } finally {
      setIsTogglingJob(false)
    }
  }

  const copyInvite = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const assignInterview = async (application: ApplicantView) => {
    if (!selectedJobId) return
    await updateApplicationStatus(application.id, 'interview')
    const link = `${window.location.origin}/interview-avatar?job=${selectedJobId}`
    setInvite({ link, email: application.candidateEmail, name: application.candidateName })
    setCopied(false)
    await copyInvite(link)
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreateError('')

    const salaryMin = form.salaryMin.trim() ? Number(form.salaryMin) : null
    const salaryMax = form.salaryMax.trim() ? Number(form.salaryMax) : null

    if (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin) {
      setCreateError('Maximum salary must be at least the minimum.')
      return
    }

    setIsPosting(true)
    try {
      const skills = form.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean)
        .slice(0, 30)

      const response = await fetch('/api/company/jobs', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          location: form.location.trim() || undefined,
          employmentType: form.employmentType,
          workMode: form.workMode,
          salaryMin,
          salaryMax,
          currency: form.currency.trim().toUpperCase() || 'USD',
          skills,
          status: form.status,
        }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setCreateError(data.error || 'Could not create the role. Please check the fields.')
        return
      }

      setForm(EMPTY_FORM)
      setCreateOpen(false)
      router.refresh()
    } catch {
      setCreateError('Could not create the role. Please try again.')
    } finally {
      setIsPosting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            Company workspace
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-[28px] font-semibold tracking-tight text-el-black">
            <Building2 className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
            {company.name}
          </h1>
          <p className="mt-1 text-[13px] text-el-dark-gray">
            {[company.industry, company.location].filter(Boolean).join(' · ') ||
              'Company profile'}
          </p>
          <span
            className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${STATUS_STYLES[company.status]}`}
          >
            {company.status}
          </span>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          disabled={!canPost}
          className="h-11 rounded-xl bg-el-black px-4 text-[13px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-50"
        >
          <Plus className="me-2 h-4 w-4" aria-hidden="true" />
          Post a role
        </Button>
      </div>

      {company.status !== 'approved' ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] leading-relaxed text-amber-800">
          {company.status === 'pending'
            ? 'Your company profile is awaiting admin approval. You can prepare everything here and post roles as soon as it is approved.'
            : 'This company profile was not approved. Contact the Muwaazaf team if you think this is a mistake.'}
        </div>
      ) : null}

      <Link
        href="/company/interviewer"
        className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-el-card ring-1 ring-black/[0.03] transition-colors hover:bg-el-near-white/40"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#f0eafc] text-[#5b2d91]">
          <Workflow className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold text-el-black">
            Company Agent Studio
          </span>
          <span className="mt-0.5 block text-[12px] leading-relaxed text-el-dark-gray">
            Review the interview workflow the platform assigned to {company.name}. If editing is
            enabled on your plan, adjust the interviewer and test it before candidates use it.
          </span>
        </span>
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-el-warm-gray" aria-hidden="true" />
      </Link>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="rounded-2xl bg-white p-4 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-2">
          <h2 className="px-1 text-[15px] font-semibold text-el-black">Your roles</h2>
          <p className="px-1 text-[12px] text-el-warm-gray">
            {jobs.length} {jobs.length === 1 ? 'role' : 'roles'} posted
          </p>

          <div className="mt-3 space-y-1.5">
            {jobs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-el-border-light bg-el-near-white/60 px-4 py-8 text-center">
                <p className="text-[13px] font-medium text-el-black">No roles yet.</p>
                <p className="mt-1 text-[12px] leading-relaxed text-el-dark-gray">
                  Post your first role and candidates will see it on the job board.
                </p>
              </div>
            ) : (
              jobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => openJob(job.id)}
                  aria-current={selectedJobId === job.id ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-start transition-colors ${
                    selectedJobId === job.id
                      ? 'border-el-black/20 bg-el-near-white'
                      : 'border-el-border-light bg-white hover:bg-el-near-white/70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-el-black">{job.title}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-el-warm-gray">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${JOB_STATUS_STYLES[job.status]}`}
                      >
                        {job.status}
                      </span>
                      {job.applicationCount}{' '}
                      {job.applicationCount === 1 ? 'applicant' : 'applicants'}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-el-warm-gray" aria-hidden="true" />
                </button>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-3">
          {!selectedJobId ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
              <UserRound className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
              <p className="mt-3 text-[13.5px] font-medium text-el-black">
                Select a role to see applicants.
              </p>
              <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-el-dark-gray">
                Every application appears here with its message and stage, ready for review.
              </p>
            </div>
          ) : isLoadingDetail ? (
            <div className="flex h-full min-h-[280px] items-center justify-center text-[12.5px] text-el-warm-gray">
              <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading applicants…
            </div>
          ) : detailError ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
              {detailError}
            </p>
          ) : detail ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-el-black">{detail.job.title}</h2>
                  <p className="mt-0.5 text-[12px] text-el-warm-gray">
                    {detail.applications.length}{' '}
                    {detail.applications.length === 1 ? 'applicant' : 'applicants'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {detail.job.status === 'open' ? (
                    <Link
                      href={`/jobs/${detail.job.id}`}
                      className="inline-flex h-9 items-center rounded-lg border border-el-border-light px-3 text-[12px] font-medium text-el-black hover:bg-el-near-white"
                    >
                      View listing
                    </Link>
                  ) : null}
                  <Button
                    variant="outline"
                    onClick={() => toggleJobStatus(detail.job)}
                    disabled={isTogglingJob}
                    className="h-9 rounded-lg border-el-border-light text-[12px]"
                  >
                    {isTogglingJob ? (
                      <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    {detail.job.status === 'open'
                      ? 'Close role'
                      : detail.job.status === 'draft'
                        ? 'Publish role'
                        : 'Reopen role'}
                  </Button>
                </div>
              </div>

              {invite ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
                  <p className="text-[12.5px] font-medium text-emerald-900">
                    Interview assigned{invite.name ? ` to ${invite.name}` : ''}. Share this link
                    so Nadia runs this role&apos;s interview.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                      readOnly
                      value={invite.link}
                      aria-label="Interview link"
                      className="h-9 min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 text-[12px] text-el-dark-gray"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyInvite(invite.link)}
                      className="h-9 rounded-lg border-emerald-300 text-[12px]"
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                    {invite.email ? (
                      <a
                        href={`mailto:${invite.email}?subject=${encodeURIComponent(
                          `Interview invitation: ${detail.job.title}`
                        )}&body=${encodeURIComponent(
                          `Hello${invite.name ? ` ${invite.name}` : ''},\n\nYou have been invited to complete an interview for ${detail.job.title} at ${company.name}.\n\nOpen this link to start: ${invite.link}\n\nGood luck!`
                        )}`}
                        className="inline-flex h-9 items-center rounded-lg bg-el-black px-3 text-[12px] font-semibold text-white hover:bg-el-dark-gray"
                      >
                        Email candidate
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {detail.applications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-el-border-light bg-el-near-white/60 px-4 py-10 text-center">
                  <CircleDashed className="mx-auto h-5 w-5 text-el-warm-gray" aria-hidden="true" />
                  <p className="mt-2 text-[13px] font-medium text-el-black">
                    No applications yet.
                  </p>
                  <p className="mt-1 text-[12px] text-el-dark-gray">
                    Candidates who apply will show up here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-black/[0.05]">
                  {detail.applications.map((application) => (
                    <div key={application.id} className="space-y-2 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-el-black">
                            {application.candidateName || application.candidateEmail || 'Candidate'}
                          </p>
                          <p className="flex items-center gap-1.5 text-[11px] text-el-warm-gray">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Applied{' '}
                            {new Date(application.createdAt).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {application.interview ? (
                            <Link
                              href={`/company/reports/${application.interview.reportId}`}
                              title={application.interview.verdict}
                              className="inline-flex items-center gap-1 rounded-full bg-el-black px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-el-dark-gray"
                            >
                              Nadia {application.interview.score}/100
                            </Link>
                          ) : (
                            <span className="rounded-full bg-el-near-white px-2 py-0.5 text-[10.5px] text-el-warm-gray ring-1 ring-black/[0.05]">
                              Not interviewed
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${APPLICATION_STYLES[application.status]}`}
                          >
                            {APPLICATION_LABELS[application.status]}
                          </span>
                          <select
                            aria-label="Change application stage"
                            value={application.status}
                            disabled={updatingApplication === application.id}
                            onChange={(event) =>
                              updateApplicationStatus(
                                application.id,
                                event.target.value as ApplicationStatus
                              )
                            }
                            className="h-8 rounded-lg border border-el-border-light bg-white px-2 text-[11.5px] text-el-dark-gray outline-none focus:ring-2 focus:ring-el-black/20"
                          >
                            {(Object.keys(APPLICATION_LABELS) as ApplicationStatus[]).map((status) => (
                              <option key={status} value={status}>
                                {APPLICATION_LABELS[status]}
                              </option>
                            ))}
                          </select>
                          {application.status !== 'interview' ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => assignInterview(application)}
                              disabled={updatingApplication === application.id}
                              className="h-8 rounded-lg border-el-border-light px-2 text-[11px]"
                            >
                              Assign interview
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      {application.coverLetter ? (
                        <details className="rounded-lg bg-el-near-white/70 px-3 py-2">
                          <summary className="cursor-pointer text-[11.5px] font-medium text-el-dark-gray">
                            Message from candidate
                          </summary>
                          <p className="mt-2 whitespace-pre-line text-[12px] leading-relaxed text-el-dark-gray">
                            {application.coverLetter}
                          </p>
                        </details>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Post a role</DialogTitle>
            <DialogDescription>
              This appears on the public job board as soon as you publish it.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            {createError ? (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                {createError}
              </p>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="job-title" className="text-[13px] font-medium">
                Role title
              </Label>
              <Input
                id="job-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Senior Frontend Engineer"
                required
                minLength={3}
                maxLength={160}
                className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-description" className="text-[13px] font-medium">
                Job description
              </Label>
              <Textarea
                id="job-description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Responsibilities, requirements, and what success looks like…"
                rows={7}
                required
                minLength={20}
                maxLength={20000}
                className="rounded-xl border-el-border-light bg-white text-[13.5px] shadow-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job-location" className="text-[13px] font-medium">
                  Location
                </Label>
                <Input
                  id="job-location"
                  value={form.location}
                  onChange={(event) => setForm({ ...form, location: event.target.value })}
                  placeholder="e.g. Beirut or Remote"
                  maxLength={160}
                  className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-skills" className="text-[13px] font-medium">
                  Skills (comma separated)
                </Label>
                <Input
                  id="job-skills"
                  value={form.skills}
                  onChange={(event) => setForm({ ...form, skills: event.target.value })}
                  placeholder="React, TypeScript, SQL"
                  className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job-employment" className="text-[13px] font-medium">
                  Employment type
                </Label>
                <select
                  id="job-employment"
                  value={form.employmentType}
                  onChange={(event) => setForm({ ...form, employmentType: event.target.value })}
                  className="h-11 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13.5px] text-el-black outline-none focus:ring-2 focus:ring-el-black/20"
                >
                  <option value="full_time">Full time</option>
                  <option value="part_time">Part time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                  <option value="freelance">Freelance</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-mode" className="text-[13px] font-medium">
                  Work mode
                </Label>
                <select
                  id="job-mode"
                  value={form.workMode}
                  onChange={(event) => setForm({ ...form, workMode: event.target.value })}
                  className="h-11 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13.5px] text-el-black outline-none focus:ring-2 focus:ring-el-black/20"
                >
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="job-salary-min" className="text-[13px] font-medium">
                  Salary min
                </Label>
                <Input
                  id="job-salary-min"
                  type="number"
                  min={0}
                  value={form.salaryMin}
                  onChange={(event) => setForm({ ...form, salaryMin: event.target.value })}
                  placeholder="Optional"
                  className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-salary-max" className="text-[13px] font-medium">
                  Salary max
                </Label>
                <Input
                  id="job-salary-max"
                  type="number"
                  min={0}
                  value={form.salaryMax}
                  onChange={(event) => setForm({ ...form, salaryMax: event.target.value })}
                  placeholder="Optional"
                  className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-currency" className="text-[13px] font-medium">
                  Currency
                </Label>
                <Input
                  id="job-currency"
                  value={form.currency}
                  onChange={(event) => setForm({ ...form, currency: event.target.value })}
                  maxLength={3}
                  className="h-11 rounded-xl border-el-border-light bg-white text-[14px] uppercase shadow-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="job-status" className="text-[13px] font-medium">
                Visibility
              </Label>
              <select
                id="job-status"
                value={form.status}
                onChange={(event) =>
                  setForm({ ...form, status: event.target.value as 'open' | 'draft' })
                }
                className="h-11 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13.5px] text-el-black outline-none focus:ring-2 focus:ring-el-black/20"
              >
                <option value="open">Publish now (visible on the job board)</option>
                <option value="draft">Save as draft</option>
              </select>
            </div>

            <Button
              type="submit"
              disabled={isPosting}
              className="h-11 w-full rounded-xl bg-el-black text-[13.5px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-60"
            >
              {isPosting ? <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Create role
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
