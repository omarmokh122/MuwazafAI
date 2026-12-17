import {
  companyInterviewerCreateSchema,
  companyInterviewerSaveSchema,
} from '@/lib/company-interviewer/schemas'
import { createCompanyStarterWorkflow } from '@/lib/company-interviewer/starter'
import {
  getCompanyInterviewer,
  isCompanyInterviewerStoreConfigured,
  updateCompanyInterviewerContent,
  upsertCompanyInterviewer,
} from '@/lib/company-interviewer/store'
import {
  applyCompanyWorkflowEdits,
  interviewerWorkflowIsReady,
  redactInterviewerForCompany,
} from '@/lib/company-interviewer/workflow'
import { companyCanBrandInterviewer, companyCanCustomizeInterviewer } from '@/lib/billing/guards'
import { getCompanyForOwner } from '@/lib/jobs/store'
import type { CompanyRecord } from '@/lib/jobs/types'
import type { GuardContext } from '@/lib/security/api-guard'
import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'

export const runtime = 'nodejs'

async function loadOwnedCompany(context: GuardContext): Promise<Response | CompanyRecord> {
  if (context.demo) return apiError('Use a real company account for this workspace.', 403)
  if (!context.userId) return apiError('Sign in to continue.', 401)

  const company = await getCompanyForOwner(context.userId)
  if (!company) return apiError('Create a company profile first.', 404)
  return company
}

export const GET = withGetGuard(
  { scope: 'company:interviewer:read', limit: 60, windowMs: 60_000 },
  async (_request, context) => {
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const owned = await loadOwnedCompany(context)
    if (owned instanceof Response) return owned

    const interviewer = await getCompanyInterviewer(owned.id)
    return json({
      company: owned,
      interviewer: interviewer ? redactInterviewerForCompany(interviewer) : null,
    })
  }
)

export const PUT = withJsonGuard(
  {
    scope: 'company:interviewer:save',
    schema: companyInterviewerSaveSchema,
    limit: 20,
    windowMs: 60_000,
    maxBytes: 256 * 1024,
  },
  async (_request, data, context) => {
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const ownedCompany = await loadOwnedCompany(context)
    if (ownedCompany instanceof Response) return ownedCompany
    if (ownedCompany.status !== 'approved') {
      return apiError('Your company must be approved before editing its interviewer.', 403)
    }

    const existing = await getCompanyInterviewer(ownedCompany.id)
    if (!existing) return apiError('The platform has not assigned an interviewer yet.', 404)
    if (!(await companyCanCustomizeInterviewer(ownedCompany.owner_id, existing.companyCanEdit))) {
      return apiError('Editing is not enabled for this workspace. Contact the platform team.', 403)
    }

    const merged = applyCompanyWorkflowEdits(data.workflow, existing.workflow)
    if ('error' in merged) return apiError(merged.error, 400)
    const workflow = merged.workflow

    if (!interviewerWorkflowIsReady(workflow)) {
      return apiError(
        'Add an agent node with at least 40 characters of instructions before saving.',
        400
      )
    }

    const tagline = data.tagline?.trim() || null
    const interviewer = await updateCompanyInterviewerContent(ownedCompany.id, {
      name: data.name,
      tagline,
      workflow,
    })

    return json({ interviewer: redactInterviewerForCompany(interviewer) })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'company:interviewer:create',
    schema: companyInterviewerCreateSchema,
    limit: 5,
    windowMs: 60_000,
    maxBytes: 1024,
  },
  async (_request, _data, context) => {
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const ownedCompany = await loadOwnedCompany(context)
    if (ownedCompany instanceof Response) return ownedCompany
    if (ownedCompany.status !== 'approved') {
      return apiError('Your company must be approved before creating its interviewer.', 403)
    }
    if (!(await companyCanBrandInterviewer(ownedCompany.owner_id, false))) {
      return apiError('Choose a company plan in Billing to create your interviewer.', 402)
    }
    if (await getCompanyInterviewer(ownedCompany.id)) {
      return apiError('Your company already has an interviewer.', 409)
    }

    const workflow = createCompanyStarterWorkflow(ownedCompany.name)
    const interviewer = await upsertCompanyInterviewer({
      companyId: ownedCompany.id,
      sourceWorkflowId: null,
      name: 'Nadia',
      tagline: `Interviewer for ${ownedCompany.name}`.slice(0, 160),
      workflow,
      enabled: true,
      companyCanEdit: false,
      assignedBy: ownedCompany.owner_id,
    })

    return json({ interviewer: redactInterviewerForCompany(interviewer) }, { status: 201 })
  }
)
