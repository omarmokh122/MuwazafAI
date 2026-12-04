export type InterviewTurn = {
  role: 'interviewer' | 'candidate'
  text: string
}

export type InterviewCriterion = {
  label: string
  score: number
  note?: string
}

export type InterviewReportSource = 'account' | 'demo'

export type InterviewReport = {
  id: string
  source: InterviewReportSource
  userId: string | null
  candidateEmail?: string | null
  roleTitle: string
  jobId: string | null
  jobDescription: string | null
  agentName: string | null
  score: number
  verdict: string
  summary: string
  strengths: string[]
  improvements: string[]
  criteria: InterviewCriterion[]
  transcript: InterviewTurn[]
  createdAt: string
}

export type InterviewEvaluation = {
  score: number
  verdict: string
  strengths: string[]
  improvements: string[]
  summary: string
  criteria: InterviewCriterion[]
}

export type SaveInterviewReportInput = {
  demo: boolean
  userId?: string
  ip: string
  roleTitle: string
  jobId: string | null
  jobDescription: string | null
  agentName: string | null
  evaluation: InterviewEvaluation
  transcript: InterviewTurn[]
}
