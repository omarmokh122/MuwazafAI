import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { json } from '@/lib/security/http'
import { studioWorkflowsSaveSchema } from '@/lib/studio/schemas'
import { loadWorkflows, saveWorkflows, studioUserKey } from '@/lib/studio/store'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'studio:workflows:list', limit: 60, windowMs: 60_000 },
  async (_request, context) => {
    const userKey = studioUserKey(context)
    const workflows = await loadWorkflows(userKey)
    return json({ workflows })
  }
)

export const PUT = withJsonGuard(
  {
    scope: 'studio:workflows:save',
    schema: studioWorkflowsSaveSchema,
    limit: 30,
    windowMs: 60_000,
    maxBytes: 256 * 1024,
  },
  async (_request, data, context) => {
    const userKey = studioUserKey(context)
    await saveWorkflows(userKey, data.workflows)
    return json({ ok: true, count: data.workflows.length })
  }
)
