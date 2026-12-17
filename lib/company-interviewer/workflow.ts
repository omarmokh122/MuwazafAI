import { MODEL_PRESETS } from '@/lib/studio/models'
import type { StudioNode, StudioWorkflow } from '@/lib/studio/types'
import type { CompanyInterviewer, CompanyInterviewerAgent } from './types'

export const MIN_INTERVIEWER_PERSONA_CHARS = 40

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function resolveInterviewerAgent(
  workflow: StudioWorkflow
): CompanyInterviewerAgent | null {
  const agents = workflow.nodes.filter((node) => node.kind === 'agent')
  const agent =
    agents.find((node) => (node.config.prompt ?? '').trim().length >= MIN_INTERVIEWER_PERSONA_CHARS) ??
    agents.find((node) => Boolean(node.config.prompt?.trim()))

  const persona = agent?.config.prompt?.trim()
  if (!agent || !persona) return null

  const notes = workflow.nodes
    .filter((node) => node.kind === 'note' && node.config.attach && node.config.body?.trim())
    .map((node) => node.config.body?.trim() ?? '')
    .filter(Boolean)

  const rawName = agent.title.trim() || workflow.name.trim() || 'Company interviewer'
  const rawTagline = workflow.description.trim() || null

  return {
    name: rawName.slice(0, 80),
    tagline: rawTagline ? rawTagline.slice(0, 160) : null,
    persona: persona.slice(0, 4000),
    temperature: clamp(agent.config.temperature ?? 0.5, 0, 1.2),
    notes,
  }
}

export function interviewerWorkflowIsReady(workflow: StudioWorkflow): boolean {
  return resolveInterviewerAgent(workflow) !== null
}

// Company-facing guardrails.
//
// The platform team builds interviewer workflows in Agent Studio and may wire HTTP nodes
// with credentials. Companies can tune prompts, notes and layout, but HTTP nodes and the
// model endpoint stay platform-managed: their secrets are never sent to the company, and
// whatever the company submits for them is replaced with the stored configuration.

export const MANAGED_SECRET_PLACEHOLDER = '[managed by the Muwaazaf team]'

function redactNode(node: StudioNode): StudioNode {
  if (node.kind !== 'http') return node
  const config = { ...node.config }
  if (config.headers?.trim()) config.headers = MANAGED_SECRET_PLACEHOLDER
  if (config.requestBody?.trim()) config.requestBody = MANAGED_SECRET_PLACEHOLDER
  return { ...node, config }
}

export function redactWorkflowForCompany(workflow: StudioWorkflow): StudioWorkflow {
  return { ...workflow, nodes: workflow.nodes.map(redactNode) }
}

export function redactInterviewerForCompany(interviewer: CompanyInterviewer): CompanyInterviewer {
  return { ...interviewer, workflow: redactWorkflowForCompany(interviewer.workflow) }
}

export function isCompanyModelAllowed(modelId: string): boolean {
  return MODEL_PRESETS.some((preset) => preset.id === modelId && preset.provider === 'gemini')
}

export function applyCompanyWorkflowEdits(
  incoming: StudioWorkflow,
  stored: StudioWorkflow
): { workflow: StudioWorkflow } | { error: string } {
  if (!isCompanyModelAllowed(incoming.modelId)) {
    return { error: 'Company interviewers run on the platform Gemini models. Choose a Gemini model.' }
  }

  const storedHttp = new Map(
    stored.nodes.filter((node) => node.kind === 'http').map((node) => [node.id, node])
  )

  const nodes: StudioNode[] = []
  for (const node of incoming.nodes) {
    if (node.kind !== 'http') {
      nodes.push(node)
      continue
    }
    const original = storedHttp.get(node.id)
    if (!original) {
      return { error: 'API nodes are managed by the Muwaazaf team. Ask them to add or change one.' }
    }
    // Keep the company's layout, but always run the platform's request configuration.
    nodes.push({ ...node, title: original.title, config: original.config })
  }

  return {
    workflow: {
      ...incoming,
      id: stored.id,
      createdAt: stored.createdAt,
      nodes,
    },
  }
}
