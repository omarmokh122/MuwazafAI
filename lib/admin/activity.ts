import { createServiceClient } from '@/lib/supabase/admin'
import { loadRuns, studioUserKey } from '@/lib/studio/store'

export type ActivityKind = 'interview' | 'company' | 'job' | 'application' | 'agent'

export type ActivityItem = {
  id: string
  kind: ActivityKind
  title: string
  detail: string
  at: string
  href?: string
}

export type ActivityResult = {
  items: ActivityItem[]
  unavailable: string[]
}

export async function loadActivity(userId?: string): Promise<ActivityResult> {
  const items: ActivityItem[] = []
  const unavailable: string[] = []
  const service = createServiceClient()

  if (service) {
    const [reports, companies, jobs, applications] = await Promise.all([
      service
        .from('interview_reports')
        .select('id, role_title, score, verdict, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
      service
        .from('companies')
        .select('id, name, status, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
      service
        .from('jobs')
        .select('id, title, status, company_id, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
      service
        .from('applications')
        .select('id, status, job_id, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    if (reports.error) {
      unavailable.push('interview reports')
    } else {
      for (const row of (reports.data ?? []) as Array<{
        id: string
        role_title: string
        score: number
        verdict: string
        created_at: string
      }>) {
        items.push({
          id: `interview-${row.id}`,
          kind: 'interview',
          title: `Interview scored · ${row.score}/100`,
          detail: `${row.role_title} — ${row.verdict}`,
          at: row.created_at,
          href: `/admin/interviews/${row.id}`,
        })
      }
    }

    const companyNames = new Map<string, string>()
    if (companies.error) {
      unavailable.push('companies')
    } else {
      for (const row of (companies.data ?? []) as Array<{
        id: string
        name: string
        status: string
        created_at: string
      }>) {
        companyNames.set(row.id, row.name)
        items.push({
          id: `company-${row.id}`,
          kind: 'company',
          title: `Company ${row.status} · ${row.name}`,
          detail:
            row.status === 'pending'
              ? 'Waiting for an admin decision.'
              : `Profile is ${row.status} on the platform.`,
          at: row.created_at,
          href: '/admin/companies',
        })
      }
    }

    const jobTitles = new Map<string, string>()
    if (jobs.error) {
      unavailable.push('jobs')
    } else {
      for (const row of (jobs.data ?? []) as Array<{
        id: string
        title: string
        status: string
        company_id: string
        created_at: string
      }>) {
        jobTitles.set(row.id, row.title)
        const company = companyNames.get(row.company_id)
        items.push({
          id: `job-${row.id}`,
          kind: 'job',
          title: `Job ${row.status} · ${row.title}`,
          detail: company ? `Posted by ${company}.` : 'Posted to the job board.',
          at: row.created_at,
          href: `/jobs/${row.id}`,
        })
      }
    }

    if (applications.error) {
      unavailable.push('applications')
    } else {
      for (const row of (applications.data ?? []) as Array<{
        id: string
        status: string
        job_id: string
        created_at: string
      }>) {
        const title = jobTitles.get(row.job_id)
        items.push({
          id: `application-${row.id}`,
          kind: 'application',
          title: `Application ${row.status.replace(/_/g, ' ')}`,
          detail: title ? `For ${title}.` : 'New application received.',
          at: row.created_at,
          href: title ? `/jobs/${row.job_id}` : undefined,
        })
      }
    }
  } else {
    unavailable.push('supabase')
  }

  if (userId) {
    try {
      const runs = await loadRuns(studioUserKey({ demo: false, userId }))
      for (const run of runs.slice(0, 10)) {
        items.push({
          id: `agent-${run.id}`,
          kind: 'agent',
          title: `Agent run ${run.status} · ${run.workflowName}`,
          detail: `${run.modelLabel}${run.output ? ` — ${run.output.slice(0, 120)}` : ''}`,
          at: run.finishedAt ?? run.startedAt,
          href: '/studio/runs',
        })
      }
    } catch {
      unavailable.push('agent runs')
    }
  }

  items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())

  return { items: items.slice(0, 80), unavailable }
}
