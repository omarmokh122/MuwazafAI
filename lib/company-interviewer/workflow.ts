import type { StudioWorkflow } from '@/lib/studio/types'
import type { CompanyInterviewerAgent } from './types'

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
