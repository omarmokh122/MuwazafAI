import { createServiceClient } from '@/lib/supabase/admin'
import {
  cleanOptional,
  type ApplicationRecord,
  type ApplicationStatus,
  type CompanyRecord,
  type EmploymentType,
  type JobRecord,
  type JobStatus,
  type JobWithCompany,
  type WorkMode,
} from './types'

export type JobInput = {
  title: string
  description: string
  location?: string
  employmentType: EmploymentType
  workMode: WorkMode
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  skills: string[]
  status: 'draft' | 'open'
}

export type JobPatch = Omit<Partial<JobInput>, 'status'> & { status?: JobStatus }

export type CompanyInput = {
  name: string
  website?: string
  industry?: string
  location?: string
  about?: string
}

export type ApplicantView = {
  id: string
  status: ApplicationStatus
  coverLetter: string | null
  createdAt: string
  candidateEmail: string | null
  candidateName: string | null
  /** The applicant's latest Nadia interview for this job, if any. */
  interview: { reportId: string; score: number; verdict: string; createdAt: string } | null
}

export type AdminCompanyView = CompanyRecord & {
  ownerEmail: string | null
}

export type JobDetail = {
  job: JobRecord
  companyName: string
  companyLocation: string | null
  companyAbout: string | null
  companyWebsite: string | null
  applied: boolean
  applicationStatus: ApplicationStatus | null
}

function db() {
  const client = createServiceClient()
  if (!client) throw new Error('Supabase service role is not configured.')
  return client
}

export function isJobsStoreConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

type JoinedCompany = {
  name: string
  location: string | null
  status: string
  about?: string | null
  website?: string | null
}

type JoinedJobRow = JobRecord & {
  companies: JoinedCompany | JoinedCompany[] | null
}

function firstCompany(value: JoinedJobRow['companies']): JoinedCompany | null {
  if (!value) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function toJobRecord(row: JoinedJobRow): JobRecord {
  return {
    id: row.id,
    company_id: row.company_id,
    title: row.title,
    description: row.description,
    location: row.location,
    employment_type: row.employment_type,
    work_mode: row.work_mode,
    salary_min: row.salary_min,
    salary_max: row.salary_max,
    currency: row.currency,
    skills: row.skills,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function toJobWithCompany(row: JoinedJobRow): JobWithCompany {
  const company = firstCompany(row.companies)
  return {
    ...toJobRecord(row),
    companyName: company?.name ?? 'Company',
    companyLocation: company?.location ?? null,
  }
}

export async function getCompanyForOwner(ownerId: string): Promise<CompanyRecord | null> {
  const { data, error } = await db()
    .from('companies')
    .select('*')
    .eq('owner_id', ownerId)
    .maybeSingle()

  if (error) throw error
  return (data as CompanyRecord | null) ?? null
}

export async function createCompany(
  ownerId: string,
  input: CompanyInput
): Promise<CompanyRecord> {
  const { data, error } = await db()
    .from('companies')
    .insert({
      owner_id: ownerId,
      name: input.name,
      website: cleanOptional(input.website),
      industry: cleanOptional(input.industry),
      location: cleanOptional(input.location),
      about: cleanOptional(input.about),
      status: 'pending',
    })
    .select('*')
    .single()

  if (error) throw error
  return data as CompanyRecord
}

export async function listOpenJobs(): Promise<JobWithCompany[]> {
  const { data, error } = await db()
    .from('jobs')
    .select('*, companies!inner(name, location, status)')
    .eq('status', 'open')
    .eq('companies.status', 'approved')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) throw error
  return ((data ?? []) as JoinedJobRow[]).map(toJobWithCompany)
}

export async function getJobDetail(
  jobId: string,
  candidateId?: string
): Promise<JobDetail | null> {
  const { data, error } = await db()
    .from('jobs')
    .select('*, companies!inner(name, location, status, about, website)')
    .eq('id', jobId)
    .eq('companies.status', 'approved')
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const row = data as JoinedJobRow
  const company = firstCompany(row.companies)
  const job = toJobRecord(row)

  let applied = false
  let applicationStatus: ApplicationStatus | null = null

  if (candidateId) {
    const { data: application, error: applicationError } = await db()
      .from('applications')
      .select('status')
      .eq('job_id', jobId)
      .eq('candidate_id', candidateId)
      .maybeSingle()

    if (applicationError) throw applicationError
    if (application) {
      applied = true
      applicationStatus = (application as { status: ApplicationStatus }).status
    }
  }

  return {
    job,
    companyName: company?.name ?? 'Company',
    companyLocation: company?.location ?? null,
    companyAbout: company?.about ?? null,
    companyWebsite: company?.website ?? null,
    applied,
    applicationStatus,
  }
}

export async function createJob(companyId: string, input: JobInput): Promise<JobRecord> {
  const { data, error } = await db()
    .from('jobs')
    .insert({
      company_id: companyId,
      title: input.title,
      description: input.description,
      location: cleanOptional(input.location),
      employment_type: input.employmentType,
      work_mode: input.workMode,
      salary_min: input.salaryMin,
      salary_max: input.salaryMax,
      currency: input.currency.toUpperCase(),
      skills: input.skills,
      status: input.status,
    })
    .select('*')
    .single()

  if (error) throw error
  return data as JobRecord
}

export async function listCompanyJobs(
  companyId: string
): Promise<Array<JobRecord & { applicationCount: number }>> {
  const { data, error } = await db()
    .from('jobs')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })

  if (error) throw error
  const jobs = (data ?? []) as JobRecord[]
  if (jobs.length === 0) return []

  const { data: applications, error: countError } = await db()
    .from('applications')
    .select('job_id')
    .in(
      'job_id',
      jobs.map((job) => job.id)
    )

  if (countError) throw countError

  const counts = new Map<string, number>()
  for (const row of (applications ?? []) as Array<{ job_id: string }>) {
    counts.set(row.job_id, (counts.get(row.job_id) ?? 0) + 1)
  }

  return jobs.map((job) => ({ ...job, applicationCount: counts.get(job.id) ?? 0 }))
}

export async function getCompanyJobDetail(
  companyId: string,
  jobId: string
): Promise<{ job: JobRecord; applications: ApplicantView[] } | null> {
  const { data, error } = await db()
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .eq('company_id', companyId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const { data: rows, error: applicationsError } = await db()
    .from('applications')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })

  if (applicationsError) throw applicationsError

  const applications = (rows ?? []) as ApplicationRecord[]
  const enriched: ApplicantView[] = []

  // Latest interview per applicant for this job. Only applicants' own reports for
  // this exact job are read, so a company never sees unrelated practice sessions.
  const latestInterview = new Map<string, ApplicantView['interview']>()
  if (applications.length > 0) {
    const { data: reports } = await db()
      .from('interview_reports')
      .select('id, user_id, score, verdict, created_at')
      .eq('job_id', jobId)
      .in(
        'user_id',
        applications.map((application) => application.candidate_id)
      )
      .order('created_at', { ascending: false })
    for (const report of (reports ?? []) as Array<{
      id: string
      user_id: string
      score: number
      verdict: string
      created_at: string
    }>) {
      if (latestInterview.has(report.user_id)) continue
      latestInterview.set(report.user_id, {
        reportId: report.id,
        score: Math.round(Number(report.score) || 0),
        verdict: report.verdict,
        createdAt: report.created_at,
      })
    }
  }

  for (const application of applications) {
    const [{ data: profile }, { data: userData }] = await Promise.all([
      db()
        .from('profiles')
        .select('full_name')
        .eq('id', application.candidate_id)
        .maybeSingle(),
      db().auth.admin.getUserById(application.candidate_id),
    ])

    enriched.push({
      id: application.id,
      status: application.status,
      coverLetter: application.cover_letter,
      createdAt: application.created_at,
      candidateEmail: userData?.user?.email ?? null,
      candidateName: (profile as { full_name: string | null } | null)?.full_name ?? null,
      interview: latestInterview.get(application.candidate_id) ?? null,
    })
  }

  return { job: data as JobRecord, applications: enriched }
}

export async function updateCompanyJob(
  companyId: string,
  jobId: string,
  patch: JobPatch
): Promise<JobRecord> {
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (patch.title !== undefined) update.title = patch.title
  if (patch.description !== undefined) update.description = patch.description
  if (patch.location !== undefined) update.location = cleanOptional(patch.location)
  if (patch.employmentType !== undefined) update.employment_type = patch.employmentType
  if (patch.workMode !== undefined) update.work_mode = patch.workMode
  if (patch.salaryMin !== undefined) update.salary_min = patch.salaryMin
  if (patch.salaryMax !== undefined) update.salary_max = patch.salaryMax
  if (patch.currency !== undefined) update.currency = patch.currency.toUpperCase()
  if (patch.skills !== undefined) update.skills = patch.skills
  if (patch.status !== undefined) update.status = patch.status

  const { data, error } = await db()
    .from('jobs')
    .update(update)
    .eq('id', jobId)
    .eq('company_id', companyId)
    .select('*')
    .single()

  if (error) throw error
  return data as JobRecord
}

export type ApplyResult =
  | { ok: true }
  | { ok: false; reason: 'not_found' | 'closed' | 'duplicate' }

export async function applyToJob(
  jobId: string,
  candidateId: string,
  coverLetter: string | null
): Promise<ApplyResult> {
  const { data: job, error: jobError } = await db()
    .from('jobs')
    .select('id, status')
    .eq('id', jobId)
    .maybeSingle()

  if (jobError) throw jobError
  if (!job) return { ok: false, reason: 'not_found' }
  if ((job as { status: string }).status !== 'open') return { ok: false, reason: 'closed' }

  const { error } = await db().from('applications').insert({
    job_id: jobId,
    candidate_id: candidateId,
    cover_letter: coverLetter,
    status: 'applied',
  })

  if (error) {
    if (error.code === '23505') return { ok: false, reason: 'duplicate' }
    throw error
  }

  return { ok: true }
}

export async function setApplicationStatusForCompany(
  companyId: string,
  applicationId: string,
  status: ApplicationStatus
): Promise<boolean> {
  const { data: application, error } = await db()
    .from('applications')
    .select('id, job_id')
    .eq('id', applicationId)
    .maybeSingle()

  if (error) throw error
  if (!application) return false

  const { data: job, error: jobError } = await db()
    .from('jobs')
    .select('id, company_id')
    .eq('id', (application as { job_id: string }).job_id)
    .maybeSingle()

  if (jobError) throw jobError
  if (!job || (job as { company_id: string }).company_id !== companyId) return false

  const { error: updateError } = await db()
    .from('applications')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', applicationId)

  if (updateError) throw updateError
  return true
}

export async function listCompaniesForAdmin(): Promise<AdminCompanyView[]> {
  const { data, error } = await db()
    .from('companies')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) throw error

  const companies = (data ?? []) as CompanyRecord[]
  const result: AdminCompanyView[] = []

  for (const company of companies) {
    const { data: userData } = await db().auth.admin.getUserById(company.owner_id)
    result.push({ ...company, ownerEmail: userData?.user?.email ?? null })
  }

  return result
}

export async function reviewCompany(
  companyId: string,
  action: 'approve' | 'reject',
  adminId: string
): Promise<CompanyRecord | null> {
  const { data, error } = await db()
    .from('companies')
    .update({
      status: action === 'approve' ? 'approved' : 'rejected',
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', companyId)
    .select('*')
    .maybeSingle()

  if (error) throw error
  return (data as CompanyRecord | null) ?? null
}

/** Whether the candidate has applied to this job (job interviews count against the company's plan). */
export async function hasAppliedToJob(candidateId: string, jobId: string): Promise<boolean> {
  const { data, error } = await db()
    .from('applications')
    .select('id')
    .eq('job_id', jobId)
    .eq('candidate_id', candidateId)
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}
