import type { JobRecord } from '@/lib/jobs/types'
import type { InterviewerSettings } from './settings'
import type { StudioWorkflow } from '@/lib/studio/types'

export type CompanyInterviewer = {
  id: string
  companyId: string
  sourceWorkflowId: string | null
  name: string
  tagline: string | null
  workflow: StudioWorkflow
  enabled: boolean
  companyCanEdit: boolean
  settings: InterviewerSettings
  assignedBy: string | null
  createdAt: string
  updatedAt: string
}

export type CompanyInterviewerAgent = {
  name: string
  tagline: string | null
  persona: string
  temperature: number
  notes: string[]
}

export type JobInterviewerContext = {
  companyId: string
  companyName: string
  companyOwnerId: string
  job: JobRecord
  interviewer: CompanyInterviewer | null
}
