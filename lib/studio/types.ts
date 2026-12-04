export type StudioNodeKind = 'input' | 'agent' | 'tool' | 'http' | 'note' | 'output'

export type StudioNodeConfig = {
  prompt?: string
  tools?: string[]
  toolId?: string
  toolArgs?: string
  method?: string
  url?: string
  headers?: string
  requestBody?: string
  body?: string
  color?: string
  attach?: boolean
  temperature?: number
}

export type StudioNode = {
  id: string
  kind: StudioNodeKind
  title: string
  x: number
  y: number
  config: StudioNodeConfig
}

export type StudioEdge = {
  id: string
  from: string
  to: string
}

export type StudioWorkflow = {
  id: string
  name: string
  description: string
  template: string
  modelId: string
  nodes: StudioNode[]
  edges: StudioEdge[]
  createdAt: string
  updatedAt: string
}

export type StudioNote = {
  id: string
  text: string
  x: number
  y: number
  color: string
}

export type StudioCanvas = {
  notes: StudioNote[]
  links: StudioEdge[]
}

export type StudioRunStatus = 'running' | 'completed' | 'failed'

export type RunEventType =
  | 'run_started'
  | 'node_started'
  | 'node_completed'
  | 'node_skipped'
  | 'model_request'
  | 'model_response'
  | 'tool_call'
  | 'tool_result'
  | 'run_completed'
  | 'run_failed'

export type RunEvent = {
  seq: number
  type: RunEventType
  at: string
  nodeId?: string
  nodeTitle?: string
  message?: string
  detail?: string
  durationMs?: number
}

export type StudioRun = {
  id: string
  workflowId: string
  workflowName: string
  modelLabel: string
  status: StudioRunStatus
  input: string
  output: string
  startedAt: string
  finishedAt?: string
  events: RunEvent[]
}

export type StudioRunSummary = Omit<StudioRun, 'events'> & { eventCount: number }

export type StudioToolInfo = {
  id: string
  label: string
  description: string
  category: 'career' | 'interview' | 'law' | 'learning'
}
