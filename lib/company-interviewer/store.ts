import { studioWorkflowSchema } from '@/lib/studio/schemas'
import { createServiceClient } from '@/lib/supabase/admin'
import type { JobRecord } from '@/lib/jobs/types'
import type { StudioWorkflow } from '@/lib/studio/types'
import { parseInterviewerSettings, type InterviewerSettings } from './settings'
import type { CompanyInterviewer, JobInterviewerContext } from './types'

type InterviewerRow = {
  id: string
  company_id: string
  source_workflow_id: string | null
  name: string
  tagline: string | null
  workflow: unknown
  enabled: boolean
  company_can_edit: boolean
  /** Absent until migration 0006 is applied. */
  settings?: unknown
  assigned_by: string | null
  created_at: string
  updated_at: string
}

type JobCompanyRow = JobRecord & {
  companies:
    | { name: string; status: string; owner_id: string }
    | Array<{ name: string; status: string; owner_id: string }>
    | null
}

function db() {
  const client = createServiceClient()
  if (!client) throw new Error('Supabase service role is not configured.')
  return client
}

export function isCompanyInterviewerStoreConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

function toInterviewer(row: InterviewerRow): CompanyInterviewer | null {
  const parsed = studioWorkflowSchema.safeParse(row.workflow)
  if (!parsed.success) return null

  return {
    id: row.id,
    companyId: row.company_id,
    sourceWorkflowId: row.source_workflow_id,
    name: row.name,
    tagline: row.tagline,
    workflow: parsed.data,
    enabled: row.enabled,
    companyCanEdit: row.company_can_edit,
    settings: parseInterviewerSettings(row.settings),
    assignedBy: row.assigned_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getCompanyInterviewer(
  companyId: string
): Promise<CompanyInterviewer | null> {
  const { data, error } = await db()
    .from('company_interviewers')
    .select('*')
    .eq('company_id', companyId)
    .maybeSingle()

  if (error) throw error
  return data ? toInterviewer(data as InterviewerRow) : null
}

export async function listCompanyInterviewers(): Promise<CompanyInterviewer[]> {
  const { data, error } = await db()
    .from('company_interviewers')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(200)

  if (error) throw error
  return ((data ?? []) as InterviewerRow[])
    .map(toInterviewer)
    .filter((row): row is CompanyInterviewer => row !== null)
}

export async function upsertCompanyInterviewer(input: {
  companyId: string
  sourceWorkflowId: string | null
  name: string
  tagline: string | null
  workflow: StudioWorkflow
  enabled: boolean
  companyCanEdit: boolean
  assignedBy: string
}): Promise<CompanyInterviewer> {
  const now = new Date().toISOString()
  const { data, error } = await db()
    .from('company_interviewers')
    .upsert(
      {
        company_id: input.companyId,
        source_workflow_id: input.sourceWorkflowId,
        name: input.name,
        tagline: input.tagline,
        workflow: input.workflow,
        enabled: input.enabled,
        company_can_edit: input.companyCanEdit,
        assigned_by: input.assignedBy,
        updated_at: now,
      },
      { onConflict: 'company_id' }
    )
    .select('*')
    .single()

  if (error) throw error
  const interviewer = toInterviewer(data as InterviewerRow)
  if (!interviewer) throw new Error('The assigned workflow is invalid.')
  return interviewer
}

export async function updateCompanyInterviewerContent(
  companyId: string,
  input: { name: string; tagline: string | null; workflow: StudioWorkflow }
): Promise<CompanyInterviewer> {
  const { data, error } = await db()
    .from('company_interviewers')
    .update({
      name: input.name,
      tagline: input.tagline,
      workflow: input.workflow,
      updated_at: new Date().toISOString(),
    })
    .eq('company_id', companyId)
    .select('*')
    .single()

  if (error) throw error
  const interviewer = toInterviewer(data as InterviewerRow)
  if (!interviewer) throw new Error('The saved workflow is invalid.')
  return interviewer
}

/** Saves the name, title and settings a company controls on any paid plan. */
export async function updateCompanyInterviewerSettings(
  companyId: string,
  input: { name: string; tagline: string | null; settings: InterviewerSettings }
): Promise<CompanyInterviewer> {
  const { data, error } = await db()
    .from('company_interviewers')
    .update({
      name: input.name,
      tagline: input.tagline,
      settings: input.settings,
      updated_at: new Date().toISOString(),
    })
    .eq('company_id', companyId)
    .select('*')
    .single()

  if (error) throw error
  const interviewer = toInterviewer(data as InterviewerRow)
  if (!interviewer) throw new Error('The saved interviewer is invalid.')
  return interviewer
}

export async function updateCompanyInterviewerFlags(
  companyId: string,
  input: { enabled?: boolean; companyCanEdit?: boolean }
): Promise<CompanyInterviewer> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (typeof input.enabled === 'boolean') patch.enabled = input.enabled
  if (typeof input.companyCanEdit === 'boolean') patch.company_can_edit = input.companyCanEdit

  const { data, error } = await db()
    .from('company_interviewers')
    .update(patch)
    .eq('company_id', companyId)
    .select('*')
    .single()

  if (error) throw error
  const interviewer = toInterviewer(data as InterviewerRow)
  if (!interviewer) throw new Error('The saved workflow is invalid.')
  return interviewer
}

export async function deleteCompanyInterviewer(companyId: string): Promise<void> {
  const { error } = await db()
    .from('company_interviewers')
    .delete()
    .eq('company_id', companyId)

  if (error) throw error
}

export async function getInterviewerForJob(jobId: string): Promise<JobInterviewerContext | null> {
  // Only open jobs at approved companies can be interviewed for; the job record is
  // the server's source of truth for the role and job description.
  const { data, error } = await db()
    .from('jobs')
    .select('*, companies!inner(name, status, owner_id)')
    .eq('id', jobId)
    .eq('status', 'open')
    .eq('companies.status', 'approved')
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const { companies, ...job } = data as JobCompanyRow
  const company = Array.isArray(companies) ? (companies[0] ?? null) : companies
  if (!company) return null

  return {
    companyId: job.company_id,
    companyName: company.name,
    companyOwnerId: company.owner_id,
    job,
    interviewer: await getCompanyInterviewer(job.company_id),
  }
}
