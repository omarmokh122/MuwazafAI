import { z } from 'zod'

export const COMPANY_STATUSES = ['pending', 'approved', 'rejected'] as const
export type CompanyStatus = (typeof COMPANY_STATUSES)[number]

export const EMPLOYMENT_TYPES = [
  'full_time',
  'part_time',
  'contract',
  'internship',
  'freelance',
] as const
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const
export type WorkMode = (typeof WORK_MODES)[number]

export const JOB_STATUSES = ['draft', 'open', 'closed'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const APPLICATION_STATUSES = [
  'applied',
  'shortlisted',
  'interview',
  'rejected',
  'offer',
] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export type CompanyRecord = {
  id: string
  owner_id: string
  name: string
  website: string | null
  industry: string | null
  location: string | null
  about: string | null
  status: CompanyStatus
  created_at: string
  updated_at: string
}

export type JobRecord = {
  id: string
  company_id: string
  title: string
  description: string
  location: string | null
  employment_type: EmploymentType
  work_mode: WorkMode
  salary_min: number | null
  salary_max: number | null
  currency: string
  skills: string[]
  status: JobStatus
  created_at: string
  /** First time the job went live on the board (set by the database). */
  published_at?: string | null
  updated_at: string
}

export type ApplicationRecord = {
  id: string
  job_id: string
  candidate_id: string
  cover_letter: string | null
  status: ApplicationStatus
  created_at: string
  updated_at: string
}

export type CompanySummary = {
  name: string
  location: string | null
  status: CompanyStatus
}

export type JobWithCompany = JobRecord & {
  companyName: string
  companyLocation: string | null
}

const optionalText = (max: number) => z.string().trim().max(max).optional()

export const companyRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    website: optionalText(200),
    industry: optionalText(120),
    location: optionalText(160),
    about: optionalText(2000),
  })
  .strict()

const jobFields = {
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(20).max(20000),
  location: optionalText(160),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  workMode: z.enum(WORK_MODES),
  salaryMin: z.number().int().min(0).max(10_000_000).nullable(),
  salaryMax: z.number().int().min(0).max(10_000_000).nullable(),
  currency: z.string().trim().length(3),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  status: z.enum(['draft', 'open']),
}

export const jobCreateSchema = z
  .object(jobFields)
  .strict()
  .refine(
    (data) =>
      data.salaryMin === null || data.salaryMax === null || data.salaryMax >= data.salaryMin,
    { message: 'Maximum salary must be at least the minimum.', path: ['salaryMax'] }
  )

export const jobUpdateSchema = z
  .object({
    ...jobFields,
    title: jobFields.title.optional(),
    description: jobFields.description.optional(),
    employmentType: jobFields.employmentType.optional(),
    workMode: jobFields.workMode.optional(),
    salaryMin: jobFields.salaryMin.optional(),
    salaryMax: jobFields.salaryMax.optional(),
    currency: jobFields.currency.optional(),
    skills: jobFields.skills.optional(),
    status: z.enum(JOB_STATUSES).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: 'No changes provided.' })

export const applySchema = z
  .object({
    coverLetter: optionalText(6000),
  })
  .strict()

export const applicationStatusSchema = z
  .object({
    status: z.enum(APPLICATION_STATUSES),
  })
  .strict()

export const adminCompanyReviewSchema = z
  .object({
    companyId: z.string().uuid(),
    action: z.enum(['approve', 'reject']),
  })
  .strict()

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export function cleanOptional(value: string | undefined | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}
