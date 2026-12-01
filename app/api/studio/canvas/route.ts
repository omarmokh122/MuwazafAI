import { withGetGuard, withJsonGuard } from '@/lib/security/api-guard'
import { json } from '@/lib/security/http'
import { studioCanvasSaveSchema } from '@/lib/studio/schemas'
import { loadCanvas, saveCanvas, studioUserKey } from '@/lib/studio/store'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'studio:canvas:get', limit: 60, windowMs: 60_000 },
  async (_request, context) => {
    const userKey = studioUserKey(context)
    const canvas = await loadCanvas(userKey)
    return json({ canvas })
  }
)

export const PUT = withJsonGuard(
  {
    scope: 'studio:canvas:save',
    schema: studioCanvasSaveSchema,
    limit: 60,
    windowMs: 60_000,
    maxBytes: 128 * 1024,
  },
  async (_request, data, context) => {
    const userKey = studioUserKey(context)
    await saveCanvas(userKey, data.canvas)
    return json({ ok: true })
  }
)
