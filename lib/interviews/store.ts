import { createHash } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase/admin'
import { kvGetJson, kvPrependJsonList } from '@/lib/kv/redis'
import type {
  InterviewCriterion,
  InterviewReport,
  InterviewTurn,
  SaveInterviewReportInput,
} from './types'

const DEMO_KEY_PREFIX = 'muwaazaf:interviews:v1:demo'
const DEMO_TTL_SECONDS = 60 * 60 * 24 * 30
const DEMO_MAX_REPORTS = 30
const ACCOUNT_LIST_LIMIT = 200

type ReportRow = {
  id: string
  user_id: string
  role_title: string
  job_id: string | null
  job_description: string | null
  agent_name: string | null
  score: number
  verdict: string
  summary: string
  strengths: unknown
  improvements: unknown
  criteria: unknown
  transcript: unknown
  created_at: string
}

function demoKey(ip: string): string {
  const hash = createHash('sha256').update(ip || 'unknown').digest('hex').slice(0, 20)
  return `${DEMO_KEY_PREFIX}:${hash}`
}

function asStringArray(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 400))
    .slice(0, max)
}

function asCriteria(value: unknown): InterviewCriterion[] {
  if (!Array.isArray(value)) return []
  const criteria: InterviewCriterion[] = []
  for (const item of value.slice(0, 6)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.label !== 'string' || !record.label.trim()) continue
    const score = Number(record.score)
    if (!Number.isFinite(score)) continue
    criteria.push({
      label: record.label.trim().slice(0, 80),
      score: Math.min(100, Math.max(0, Math.round(score))),
      ...(typeof record.note === 'string' && record.note.trim()
        ? { note: record.note.trim().slice(0, 300) }
        : {}),
    })
  }
  return criteria
}

function asTranscript(value: unknown): InterviewTurn[] {
  if (!Array.isArray(value)) return []
  const turns: InterviewTurn[] = []
  for (const item of value.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (record.role !== 'interviewer' && record.role !== 'candidate') continue
    if (typeof record.text !== 'string' || !record.text.trim()) continue
    turns.push({ role: record.role, text: record.text.trim().slice(0, 4_000) })
  }
  return turns
}

function rowToReport(row: ReportRow, source: InterviewReport['source']): InterviewReport {
  return {
    id: row.id,
    source,
    userId: row.user_id ?? null,
    roleTitle: row.role_title,
    jobId: row.job_id ?? null,
    jobDescription: row.job_description ?? null,
    agentName: row.agent_name ?? null,
    score: Math.min(100, Math.max(0, Math.round(Number(row.score) || 0))),
    verdict: row.verdict,
    summary: row.summary,
    strengths: asStringArray(row.strengths, 6),
    improvements: asStringArray(row.improvements, 6),
    criteria: asCriteria(row.criteria),
    transcript: asTranscript(row.transcript),
    createdAt: row.created_at,
  }
}

export function isReportsStoreConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export async function saveInterviewReport(
  input: SaveInterviewReportInput
): Promise<InterviewReport> {
  const createdAt = new Date().toISOString()
  const base: Omit<InterviewReport, 'id' | 'createdAt' | 'source'> = {
    userId: input.userId ?? null,
    roleTitle: input.roleTitle.slice(0, 120),
    jobId: input.jobId,
    jobDescription: input.jobDescription?.slice(0, 8_000) ?? null,
    agentName: input.agentName?.slice(0, 80) ?? null,
    score: Math.min(100, Math.max(0, Math.round(input.evaluation.score))),
    verdict: input.evaluation.verdict.slice(0, 200),
    summary: input.evaluation.summary.slice(0, 2_000),
    strengths: input.evaluation.strengths.slice(0, 6),
    improvements: input.evaluation.improvements.slice(0, 6),
    criteria: input.evaluation.criteria.slice(0, 6),
    transcript: input.transcript.slice(0, 30),
  }

  if (input.demo) {
    const report: InterviewReport = {
      ...base,
      id: `demo_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      source: 'demo',
      createdAt,
    }
    await kvPrependJsonList(demoKey(input.ip), report, DEMO_MAX_REPORTS, DEMO_TTL_SECONDS)
    return report
  }

  if (!input.userId) throw new Error('Sign in to save interview reports.')
  const service = createServiceClient()
  if (!service) throw new Error('Interview report storage is not configured.')

  const { data, error } = await service
    .from('interview_reports')
    .insert({
      user_id: input.userId,
      role_title: base.roleTitle,
      job_id: base.jobId,
      job_description: base.jobDescription,
      agent_name: base.agentName,
      score: base.score,
      verdict: base.verdict,
      summary: base.summary,
      strengths: base.strengths,
      improvements: base.improvements,
      criteria: base.criteria,
      transcript: base.transcript,
    })
    .select('id, created_at')
    .single()

  if (error) throw error
  const saved = data as { id: string; created_at: string }
  return {
    ...base,
    id: saved.id,
    createdAt: saved.created_at,
    source: 'account',
  }
}

async function readDemoReports(ip: string): Promise<InterviewReport[]> {
  const stored = await kvGetJson<InterviewReport[]>(demoKey(ip))
  if (!Array.isArray(stored)) return []
  return stored
    .filter((report) => report && typeof report.id === 'string')
    .map((report) => ({
      ...report,
      source: 'demo' as const,
      userId: null,
      criteria: asCriteria(report.criteria),
    }))
    .slice(0, DEMO_MAX_REPORTS)
}

export async function listMyReports(options: {
  demo: boolean
  userId?: string
  ip: string
}): Promise<InterviewReport[]> {
  if (options.demo) return readDemoReports(options.ip)
  if (!options.userId) return []

  const service = createServiceClient()
  if (!service) throw new Error('Interview report storage is not configured.')

  const { data, error } = await service
    .from('interview_reports')
    .select('*')
    .eq('user_id', options.userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) throw error
  return ((data ?? []) as ReportRow[]).map((row) => rowToReport(row, 'account'))
}

async function loadEmails(): Promise<Map<string, string>> {
  const emails = new Map<string, string>()
  const service = createServiceClient()
  if (!service) return emails

  try {
    const { data } = await service.auth.admin.listUsers({ page: 1, perPage: 200 })
    for (const user of data?.users ?? []) {
      if (user.email) emails.set(user.id, user.email)
    }
  } catch {
    // Emails are a convenience; reports still render without them.
  }
  return emails
}

export async function listAllReports(): Promise<InterviewReport[]> {
  const service = createServiceClient()
  if (!service) throw new Error('Interview report storage is not configured.')

  const { data, error } = await service
    .from('interview_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(ACCOUNT_LIST_LIMIT)

  if (error) throw error

  const reports = ((data ?? []) as ReportRow[]).map((row) => rowToReport(row, 'account'))
  const emails = await loadEmails()
  return reports.map((report) => ({
    ...report,
    candidateEmail: report.userId ? emails.get(report.userId) ?? null : null,
  }))
}

export async function getInterviewReport(options: {
  id: string
  demo: boolean
  userId?: string
  ip: string
  admin?: boolean
}): Promise<InterviewReport | null> {
  if (options.id.startsWith('demo_')) {
    if (!options.demo) return null
    const reports = await readDemoReports(options.ip)
    return reports.find((report) => report.id === options.id) ?? null
  }

  const service = createServiceClient()
  if (!service) return null

  const { data, error } = await service
    .from('interview_reports')
    .select('*')
    .eq('id', options.id)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const row = data as ReportRow
  if (!options.admin && row.user_id !== options.userId) return null

  const report = rowToReport(row, 'account')
  if (options.admin && row.user_id) {
    try {
      const { data: userData } = await service.auth.admin.getUserById(row.user_id)
      report.candidateEmail = userData?.user?.email ?? null
    } catch {
      report.candidateEmail = null
    }
  }
  return report
}

export type InterviewStats = {
  total: number
  average: number | null
  last7: number
}

export function summarizeReports(reports: InterviewReport[]): InterviewStats {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1_000
  return {
    total: reports.length,
    average:
      reports.length > 0
        ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / reports.length)
        : null,
    last7: reports.filter((report) => new Date(report.createdAt).getTime() >= weekAgo).length,
  }
}

export async function readInterviewStats(): Promise<InterviewStats | null> {  const service = createServiceClient()
  if (!service) return null

  try {
    const { data, error } = await service
      .from('interview_reports')
      .select('score, created_at')
      .order('created_at', { ascending: false })
      .limit(1_000)

    if (error) return null

    const rows = (data ?? []) as Array<{ score: number; created_at: string }>
    if (rows.length === 0) return { total: 0, average: null, last7: 0 }

    const total = rows.length
    const sum = rows.reduce((acc, row) => acc + (Number(row.score) || 0), 0)
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1_000
    const last7 = rows.filter((row) => new Date(row.created_at).getTime() >= weekAgo).length

    return {
      total,
      average: Math.round(sum / total),
      last7,
    }
  } catch {
    return null
  }
}

/**
 * A report as the hiring company sees it: only when the report is for one of the
 * company's jobs and its author applied to that job.
 */
export async function getReportForCompany(options: {
  id: string
  companyId: string
}): Promise<InterviewReport | null> {
  const service = createServiceClient()
  if (!service) return null

  const { data, error } = await service
    .from('interview_reports')
    .select('*')
    .eq('id', options.id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const row = data as ReportRow
  if (!row.job_id || !row.user_id) return null

  const [{ data: job }, { data: application }] = await Promise.all([
    service.from('jobs').select('id').eq('id', row.job_id).eq('company_id', options.companyId).maybeSingle(),
    service
      .from('applications')
      .select('id')
      .eq('job_id', row.job_id)
      .eq('candidate_id', row.user_id)
      .maybeSingle(),
  ])
  if (!job || !application) return null

  const report = rowToReport(row, 'account')
  try {
    const { data: userData } = await service.auth.admin.getUserById(row.user_id)
    report.candidateEmail = userData?.user?.email ?? null
  } catch {
    report.candidateEmail = null
  }
  return report
}
