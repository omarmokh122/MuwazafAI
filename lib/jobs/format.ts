import type { JobRecord } from './types'

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  freelance: 'Freelance',
}

const WORK_MODE_LABELS: Record<string, string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
}

export function readJobParam(): string | null {
  if (typeof window === 'undefined') return null
  const value = new URLSearchParams(window.location.search).get('job')
  if (!value) return null
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null
}

export function jobToDescription(job: JobRecord, companyName?: string | null): string {
  const lines: string[] = [job.title]
  if (companyName) lines.push(`Company: ${companyName}`)
  if (job.location) lines.push(`Location: ${job.location}`)
  const meta = [
    EMPLOYMENT_LABELS[job.employment_type] ?? job.employment_type,
    WORK_MODE_LABELS[job.work_mode] ?? job.work_mode,
  ].filter(Boolean)
  if (meta.length > 0) lines.push(`Type: ${meta.join(' · ')}`)

  if (job.skills.length > 0) lines.push(`Skills: ${job.skills.join(', ')}`)

  const salary =
    job.salary_min !== null && job.salary_max !== null
      ? `${job.salary_min.toLocaleString()}–${job.salary_max.toLocaleString()} ${job.currency}`
      : job.salary_min !== null
        ? `From ${job.salary_min.toLocaleString()} ${job.currency}`
        : job.salary_max !== null
          ? `Up to ${job.salary_max.toLocaleString()} ${job.currency}`
          : null
  if (salary) lines.push(`Salary: ${salary}`)

  lines.push('', job.description)
  return lines.join('\n')
}
