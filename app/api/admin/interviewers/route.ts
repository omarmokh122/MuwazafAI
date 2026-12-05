import { getAdminState, type AdminState } from '@/lib/auth/admin'
import { adminInterviewerActionSchema } from '@/lib/company-interviewer/schemas'
import {
  deleteCompanyInterviewer,
  getCompanyInterviewer,
  isCompanyInterviewerStoreConfigured,
  listCompanyInterviewers,
  updateCompanyInterviewerFlags,
  upsertCompanyInterviewer,
} from '@/lib/company-interviewer/store'
import { resolveInterviewerAgent } from '@/lib/company-interviewer/workflow'
import { listCompaniesForAdmin } from '@/lib/jobs/store'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import { studioWorkflowSchema } from '@/lib/studio/schemas'
import { loadWorkflows, studioUserKey } from '@/lib/studio/store'

export const runtime = 'nodejs'

async function requireAdmin(): Promise<(AdminState & { userId: string }) | Response> {
  const state = await getAdminState()
  if (!state.isAdmin || !state.userId) return apiError('Admin access required.', 403)
  return state as AdminState & { userId: string }
}

export const GET = withGetGuard(
  { scope: 'admin:interviewers:list', limit: 60, windowMs: 60_000 },
  async () => {
    const admin = await requireAdmin()
    if (admin instanceof Response) return admin
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const [companies, interviewers, workflows] = await Promise.all([
      listCompaniesForAdmin(),
      listCompanyInterviewers(),
      loadWorkflows(studioUserKey({ demo: false, userId: admin.userId })),
    ])

    return json({
      companies,
      interviewers,
      workflows: workflows.map((workflow) => ({
        id: workflow.id,
        name: workflow.name,
        description: workflow.description,
        modelId: workflow.modelId,
        nodeCount: workflow.nodes.length,
        ready: resolveInterviewerAgent(workflow) !== null,
      })),
    })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'admin:interviewers:update',
    schema: adminInterviewerActionSchema,
    limit: 40,
    windowMs: 60_000,
    maxBytes: 8 * 1024,
  },
  async (_request, data) => {
    const admin = await requireAdmin()
    if (admin instanceof Response) return admin
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const companies = await listCompaniesForAdmin()
    if (!companies.some((company) => company.id === data.companyId)) {
      return apiError('Company not found.', 404)
    }

    if (data.action === 'assign') {
      const workflows = await loadWorkflows(
        studioUserKey({ demo: false, userId: admin.userId })
      )
      const source = workflows.find((workflow) => workflow.id === data.workflowId)
      if (!source) return apiError('Choose one of your saved Studio workflows.', 404)

      const parsed = studioWorkflowSchema.safeParse(source)
      if (!parsed.success) return apiError('That Studio workflow is invalid.', 400)

      const agent = resolveInterviewerAgent(parsed.data)
      if (!agent) {
        return apiError(
          'That workflow needs an agent node with at least 40 characters of instructions.',
          400
        )
      }

      const existing = await getCompanyInterviewer(data.companyId)
      const interviewer = await upsertCompanyInterviewer({
        companyId: data.companyId,
        sourceWorkflowId: parsed.data.id,
        name: (data.name?.trim() || agent.name).slice(0, 80),
        tagline: (data.tagline?.trim() || parsed.data.description.trim() || agent.tagline || '').slice(
          0,
          160
        ) || null,
        workflow: parsed.data,
        enabled: data.enabled ?? existing?.enabled ?? true,
        companyCanEdit: data.companyCanEdit ?? existing?.companyCanEdit ?? false,
        assignedBy: admin.userId,
      })

      return json({ interviewer })
    }

    const existing = await getCompanyInterviewer(data.companyId)
    if (!existing) return apiError('Assign a workflow before changing its flags.', 404)

    if (data.action === 'flags') {
      if (typeof data.enabled !== 'boolean' && typeof data.companyCanEdit !== 'boolean') {
        return apiError('Set at least one interviewer flag.', 400)
      }
      const interviewer = await updateCompanyInterviewerFlags(data.companyId, {
        enabled: data.enabled,
        companyCanEdit: data.companyCanEdit,
      })
      return json({ interviewer })
    }

    await deleteCompanyInterviewer(data.companyId)
    return json({ ok: true })
  }
)
