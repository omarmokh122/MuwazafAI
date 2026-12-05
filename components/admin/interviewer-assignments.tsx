'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Building2, Loader2, Save, Trash2, Workflow } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CompanyInterviewer } from '@/lib/company-interviewer/types'
import type { AdminCompanyView } from '@/lib/jobs/store'
import { cn } from '@/lib/utils'

type WorkflowOption = {
  id: string
  name: string
  description: string
  modelId: string
  nodeCount: number
  ready: boolean
}

type Draft = { workflowId: string; name: string; tagline: string }

type Payload = {
  companies: AdminCompanyView[]
  interviewers: CompanyInterviewer[]
  workflows: WorkflowOption[]
}

const STATUS_STYLES: Record<AdminCompanyView['status'], string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
}

export function InterviewerAssignments() {
  const [companies, setCompanies] = useState<AdminCompanyView[]>([])
  const [interviewers, setInterviewers] = useState<CompanyInterviewer[]>([])
  const [workflows, setWorkflows] = useState<WorkflowOption[]>([])
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    fetch('/api/admin/interviewers', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as Partial<Payload> & {
          error?: string
        }
        if (cancelled) return
        if (!response.ok) {
          setError(data.error || 'Could not load interviewer assignments.')
          return
        }

        const nextCompanies = data.companies ?? []
        const nextInterviewers = data.interviewers ?? []
        const nextWorkflows = data.workflows ?? []
        const byCompany = new Map(nextInterviewers.map((row) => [row.companyId, row]))

        setCompanies(nextCompanies)
        setInterviewers(nextInterviewers)
        setWorkflows(nextWorkflows)
        setDrafts(
          Object.fromEntries(
            nextCompanies.map((company) => {
              const assigned = byCompany.get(company.id)
              return [
                company.id,
                {
                  workflowId: assigned?.sourceWorkflowId ?? nextWorkflows[0]?.id ?? '',
                  name: assigned?.name ?? '',
                  tagline: assigned?.tagline ?? '',
                },
              ]
            })
          )
        )
      })
      .catch(() => {
        if (!cancelled) setError('Could not load interviewer assignments.')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const assignedByCompany = useMemo(
    () => new Map(interviewers.map((row) => [row.companyId, row])),
    [interviewers]
  )

  const patchDraft = (companyId: string, patch: Partial<Draft>) => {
    setDrafts((current) => {
      const base: Draft = current[companyId] ?? { workflowId: '', name: '', tagline: '' }
      return { ...current, [companyId]: { ...base, ...patch } }
    })
  }

  const post = async (companyId: string, body: Record<string, unknown>) => {
    setBusy(companyId)
    setError('')
    try {
      const response = await fetch('/api/admin/interviewers', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId, ...body }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        interviewer?: CompanyInterviewer
        error?: string
      }
      if (!response.ok) {
        setError(data.error || 'Could not update this interviewer.')
        return
      }

      if (data.interviewer) {
        const interviewer = data.interviewer
        setInterviewers((current) => [
          interviewer,
          ...current.filter((row) => row.companyId !== companyId),
        ])
        patchDraft(companyId, {
          workflowId: interviewer.sourceWorkflowId ?? '',
          name: interviewer.name,
          tagline: interviewer.tagline ?? '',
        })
      } else {
        setInterviewers((current) => current.filter((row) => row.companyId !== companyId))
      }
    } catch {
      setError('Could not update this interviewer.')
    } finally {
      setBusy(null)
    }
  }

  const assign = (company: AdminCompanyView) => {
    const draft = drafts[company.id]
    if (!draft?.workflowId) {
      setError('Choose a Studio workflow to assign.')
      return
    }
    void post(company.id, {
      action: 'assign',
      workflowId: draft.workflowId,
      name: draft.name.trim() || undefined,
      tagline: draft.tagline.trim() || undefined,
      enabled: assignedByCompany.get(company.id)?.enabled ?? true,
      companyCanEdit: assignedByCompany.get(company.id)?.companyCanEdit ?? false,
    })
  }

  const remove = (company: AdminCompanyView) => {
    if (!window.confirm(`Remove ${company.name}'s assigned interviewer?`)) return
    void post(company.id, { action: 'unassign' })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-white py-16 text-[13px] text-el-warm-gray shadow-el-card ring-1 ring-black/[0.03]">
        <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
        Loading interviewer assignments…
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

      {workflows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-el-border-light bg-white px-6 py-10 text-center shadow-el-card ring-1 ring-black/[0.03]">
          <Workflow className="mx-auto h-6 w-6 text-el-warm-gray" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-medium text-el-black">
            No Studio workflows saved yet.
          </p>
          <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-el-dark-gray">
            Build an interview workflow in Agent Studio first. Assignments copy the workflow you
            choose into the company workspace.
          </p>
          <Link
            href="/studio"
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-el-black px-4 text-[12px] font-semibold text-white hover:bg-el-dark-gray"
          >
            Open Agent Studio
          </Link>
        </div>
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
        <div className="space-y-3">
          {companies.map((company) => {
            const assigned = assignedByCompany.get(company.id)
            const draft = drafts[company.id] ?? { workflowId: '', name: '', tagline: '' }
            const selectedWorkflow = workflows.find((item) => item.id === draft.workflowId)
            const isBusy = busy === company.id
            const workflowMissing =
              Boolean(draft.workflowId) &&
              !workflows.some((item) => item.id === draft.workflowId)

            return (
              <div
                key={company.id}
                className="rounded-2xl bg-white p-4 shadow-el-card ring-1 ring-black/[0.03]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-el-black">
                      {company.name}
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                          STATUS_STYLES[company.status]
                        )}
                      >
                        {company.status}
                      </span>
                      {assigned ? (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                            assigned.enabled
                              ? 'bg-[#e9f6ef] text-[#1d6b45]'
                              : 'bg-[#fdf1e4] text-[#8a4b0f]'
                          )}
                        >
                          {assigned.enabled ? 'Interviewer live' : 'Interviewer paused'}
                        </span>
                      ) : (
                        <span className="rounded-full bg-el-near-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-el-warm-gray">
                          Unassigned
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[11.5px] text-el-warm-gray">
                      {[company.industry, company.location, company.ownerEmail]
                        .filter(Boolean)
                        .join(' · ') || 'No details provided'}
                    </p>
                    {assigned ? (
                      <p className="mt-1 text-[11.5px] text-el-warm-gray">
                        Workflow: <span className="font-medium text-el-dark-gray">{assigned.workflow.name}</span>
                        {' · '}
                        {assigned.workflow.nodes.length} nodes
                        {' · '}
                        {assigned.companyCanEdit ? 'company can edit' : 'platform-managed'}
                      </p>
                    ) : null}
                  </div>

                  {assigned ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-el-dark-gray">
                        <input
                          type="checkbox"
                          className="accent-el-black"
                          checked={assigned.enabled}
                          disabled={isBusy}
                          onChange={(event) =>
                            void post(company.id, {
                              action: 'flags',
                              enabled: event.target.checked,
                            })
                          }
                        />
                        Live
                      </label>
                      <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-el-dark-gray">
                        <input
                          type="checkbox"
                          className="accent-el-black"
                          checked={assigned.companyCanEdit}
                          disabled={isBusy}
                          onChange={(event) =>
                            void post(company.id, {
                              action: 'flags',
                              companyCanEdit: event.target.checked,
                            })
                          }
                        />
                        Company can edit
                      </label>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove interviewer"
                        className="text-el-warm-gray hover:text-red-700"
                        disabled={isBusy}
                        onClick={() => remove(company)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 grid gap-2 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <select
                    aria-label={`Workflow for ${company.name}`}
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12px]"
                    value={draft.workflowId}
                    disabled={isBusy || workflows.length === 0}
                    onChange={(event) => {
                      const workflowId = event.target.value
                      const option = workflows.find((item) => item.id === workflowId)
                      patchDraft(company.id, {
                        workflowId,
                        name: draft.name || option?.name || '',
                        tagline: draft.tagline || option?.description || '',
                      })
                    }}
                  >
                    {workflowMissing ? (
                      <option value={draft.workflowId}>
                        {assigned?.workflow.name ?? 'Assigned workflow'} (not in Studio)
                      </option>
                    ) : null}
                    {workflows.map((workflow) => (
                      <option key={workflow.id} value={workflow.id} disabled={!workflow.ready}>
                        {workflow.name} · {workflow.nodeCount} nodes
                        {workflow.ready ? '' : ' — needs agent instructions'}
                      </option>
                    ))}
                  </select>

                  <Input
                    aria-label={`Interviewer name for ${company.name}`}
                    className="h-9 text-[12px]"
                    placeholder={selectedWorkflow?.name || 'Interviewer name'}
                    maxLength={80}
                    value={draft.name}
                    disabled={isBusy}
                    onChange={(event) => patchDraft(company.id, { name: event.target.value })}
                  />

                  <Input
                    aria-label={`Tagline for ${company.name}`}
                    className="h-9 text-[12px]"
                    placeholder="Short tagline for candidates"
                    maxLength={160}
                    value={draft.tagline}
                    disabled={isBusy}
                    onChange={(event) => patchDraft(company.id, { tagline: event.target.value })}
                  />

                  <Button
                    onClick={() => assign(company)}
                    disabled={
                      isBusy || !draft.workflowId || (selectedWorkflow ? !selectedWorkflow.ready : false)
                    }
                    className="h-9 rounded-lg bg-el-black px-3 text-[12px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {assigned ? 'Update' : 'Assign'}
                  </Button>
                </div>

                {selectedWorkflow && !selectedWorkflow.ready ? (
                  <p className="mt-2 text-[11px] text-[#8a4b0f]">
                    This workflow needs an agent node with at least 40 characters of instructions.
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
