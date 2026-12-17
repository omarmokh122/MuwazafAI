import { createTemplate } from '@/lib/studio/templates'
import type { StudioWorkflow } from '@/lib/studio/types'

/** Nadia's interviewer template, minus HTTP nodes, as a company's starting point. */
export function createCompanyStarterWorkflow(companyName: string): StudioWorkflow {
  const base = createTemplate('nadia-interviewer')
  const httpIds = new Set(base.nodes.filter((node) => node.kind === 'http').map((node) => node.id))
  const inputId = base.nodes.find((node) => node.kind === 'input')?.id
  const agentId = base.nodes.find((node) => node.kind === 'agent')?.id

  const edges = base.edges.filter((edge) => !httpIds.has(edge.from) && !httpIds.has(edge.to))
  if (inputId && agentId && !edges.some((edge) => edge.from === inputId && edge.to === agentId)) {
    edges.push({ id: `${inputId}-${agentId}`, from: inputId, to: agentId })
  }

  return {
    ...base,
    name: `${companyName} interviewer`.slice(0, 120),
    nodes: base.nodes.filter((node) => !httpIds.has(node.id)),
    edges,
  }
}
