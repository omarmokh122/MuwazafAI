import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { apiError, json } from '@/lib/security/http'
import { executeWorkflow } from '@/lib/studio/engine'
import { studioRunRequestSchema } from '@/lib/studio/schemas'
import { appendRun, bumpStudioRunStats, loadRun, loadRuns, studioUserKey } from '@/lib/studio/store'
import type { RunEvent, StudioRun } from '@/lib/studio/types'
import { describeError, logEvent } from '@/lib/observability/logger'

export const runtime = 'nodejs'
export const maxDuration = 60

export const GET = withGetGuard(
  { scope: 'studio:runs:list', limit: 60, windowMs: 60_000 },
  async (request, context) => {
    const userKey = studioUserKey(context)
    const runId = request.nextUrl.searchParams.get('runId')

    if (runId) {
      if (!/^run_[a-z0-9]{4,40}$/.test(runId)) {
        return apiError('Invalid run id.', 400)
      }
      const run = await loadRun(userKey, runId)
      if (!run) return apiError('Run not found.', 404)
      return json({ run })
    }

    const runs = await loadRuns(userKey)
    return json({
      runs: runs.map(({ events, ...rest }) => ({ ...rest, eventCount: events.length })),
    })
  }
)

export const POST = withJsonGuard(
  {
    scope: 'studio:run',
    schema: studioRunRequestSchema,
    limit: 6,
    windowMs: 60_000,
    maxBytes: 192 * 1024,
  },
  async (request, data, context) => {
    const userKey = studioUserKey(context)
    const encoder = new TextEncoder()
    let run: StudioRun | null = null

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: RunEvent) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        }

        try {
          run = await executeWorkflow({
            workflow: data.workflow,
            input: data.input,
            modelOverride: data.model,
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
          try {
            if (run) {
              await appendRun(userKey, run)
              await bumpStudioRunStats(run.status)
            }
          } catch (error) {
            await logEvent('warn', 'studio_run_persist_failed', { error: describeError(error) })
          }
          if (run) {
            await logEvent(run.status === 'failed' ? 'warn' : 'info', 'studio_run', {
              runId: run.id,
              workflowId: run.workflowId,
              model: run.modelLabel,
              status: run.status,
              eventCount: run.events.length,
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
