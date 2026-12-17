import { companyCanBrandInterviewer } from '@/lib/billing/guards'
import { companyInterviewerSettingsSaveSchema } from '@/lib/company-interviewer/settings'
import { createCompanyStarterWorkflow } from '@/lib/company-interviewer/starter'
import {
  getCompanyInterviewer,
  isCompanyInterviewerStoreConfigured,
  updateCompanyInterviewerSettings,
  upsertCompanyInterviewer,
} from '@/lib/company-interviewer/store'
import { redactInterviewerForCompany } from '@/lib/company-interviewer/workflow'
import { getCompanyForOwner } from '@/lib/jobs/store'
import { describeError, logEvent } from '@/lib/observability/logger'
import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'

export const runtime = 'nodejs'

// Name, title, voice, language, tone, length, focus areas and greeting. Any paid company
// plan may change these; the persona and playbook workflow stay under the Growth plan.
export const PUT = withJsonGuard(
  {
    scope: 'company:interviewer:settings',
    schema: companyInterviewerSettingsSaveSchema,
    limit: 20,
    windowMs: 60_000,
    maxBytes: 8 * 1024,
  },
  async (_request, data, context) => {
    if (context.demo) return apiError('Use a real company account for this workspace.', 403)
    if (!context.userId) return apiError('Sign in to continue.', 401)
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Create a company profile first.', 404)

    const existing = await getCompanyInterviewer(company.id)
    if (!(await companyCanBrandInterviewer(company.owner_id, existing?.companyCanEdit ?? false))) {
      return apiError('Choose a company plan in Billing to customize your interviewer.', 402)
    }

    try {
      if (!existing) {
        await upsertCompanyInterviewer({
          companyId: company.id,
          sourceWorkflowId: null,
          name: data.name,
          tagline: data.tagline,
          workflow: createCompanyStarterWorkflow(company.name),
          enabled: true,
          companyCanEdit: false,
          assignedBy: company.owner_id,
        })
      }
      const interviewer = await updateCompanyInterviewerSettings(company.id, {
        name: data.name,
        tagline: data.tagline?.trim() || null,
        settings: data.settings,
      })
      return json({ interviewer: redactInterviewerForCompany(interviewer) })
    } catch (error) {
      await logEvent('error', 'company_interviewer_settings_failed', { error: describeError(error) })
      return apiError('Your interviewer could not be saved. Apply migration 0006 if this persists.', 500)
    }
  }
)
