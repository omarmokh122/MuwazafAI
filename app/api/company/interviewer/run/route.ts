import { getCompanyInterviewer, isCompanyInterviewerStoreConfigured } from '@/lib/company-interviewer/store'
import {
  applyCompanyWorkflowEdits,
  interviewerWorkflowIsReady,
} from '@/lib/company-interviewer/workflow'
import { companyCanCustomizeInterviewer } from '@/lib/billing/guards'
import { getCompanyForOwner } from '@/lib/jobs/store'
import { describeError, logEvent } from '@/lib/observability/logger'
import { withJsonGuard } from '@/lib/security/api-guard'
import { apiError } from '@/lib/security/http'
import { executeWorkflow } from '@/lib/studio/engine'
import { studioRunRequestSchema } from '@/lib/studio/schemas'
import type { RunEvent, StudioRun } from '@/lib/studio/types'

export const runtime = 'nodejs'
export const maxDuration = 60

export const POST = withJsonGuard(
  {
    scope: 'company:interviewer:run',
    schema: studioRunRequestSchema,
    limit: 6,
    windowMs: 60_000,
    maxBytes: 192 * 1024,
  },
  async (request, data, context) => {
    if (context.demo) return apiError('Use a real company account for this workspace.', 403)
    if (!context.userId) return apiError('Sign in to continue.', 401)
    if (!isCompanyInterviewerStoreConfigured()) {
      return apiError('Company interviewers are not configured on this deployment.', 503)
    }

    const company = await getCompanyForOwner(context.userId)
    if (!company) return apiError('Create a company profile first.', 404)
    if (company.status !== 'approved') {
      return apiError('Your company must be approved before testing its interviewer.', 403)
    }

    const interviewer = await getCompanyInterviewer(company.id)
    if (!interviewer) return apiError('The platform has not assigned an interviewer yet.', 404)
    if (!(await companyCanCustomizeInterviewer(context.userId, interviewer.companyCanEdit))) {
      return apiError('Editing is not enabled for this workspace. Contact the platform team.', 403)
    }
    if (data.workflow.id !== interviewer.workflow.id) {
      return apiError('Test runs must use your assigned interviewer workflow.', 400)
    }
    // Run the company's prompt edits, but with the stored API nodes and a platform model.
    const merged = applyCompanyWorkflowEdits(data.workflow, interviewer.workflow)
    if ('error' in merged) return apiError(merged.error, 400)
    const workflow = merged.workflow
    if (!interviewerWorkflowIsReady(workflow)) {
      return apiError(
        'Add an agent node with at least 40 characters of instructions before running.',
        400
      )
    }

    const encoder = new TextEncoder()
    let run: StudioRun | null = null

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: RunEvent) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        }

        try {
          run = await executeWorkflow({
            workflow,
            input: data.input,
            // Only the temperature may be tuned; endpoints, keys and model ids stay platform-managed.
            modelOverride:
              typeof data.model?.temperature === 'number'
                ? { temperature: data.model.temperature }
                : undefined,
            emit: send,
            signal: request.signal,
          })
        } catch (error) {
          send({
            seq: 0,
            at: new Date().toISOString(),
            type: 'run_failed',
            message: describeError(error),
          })
        } finally {
          if (run) {
            await logEvent(run.status === 'failed' ? 'warn' : 'info', 'company_interviewer_run', {
              companyId: company.id,
              runId: run.id,
              model: run.modelLabel,
              status: run.status,
            })
          }
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
      },
    })
  }
)
