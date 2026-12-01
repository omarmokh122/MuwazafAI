import { withGetGuard } from '@/lib/security/api-guard'
import { json } from '@/lib/security/http'
import { modelPresets } from '@/lib/studio/models'
import { studioToolsInfo } from '@/lib/studio/tools'

export const runtime = 'nodejs'

export const GET = withGetGuard(
  { scope: 'studio:catalog', limit: 60, windowMs: 60_000 },
  async () =>
    json({
      presets: modelPresets(),
      tools: studioToolsInfo(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      localBaseUrl: process.env.LOCAL_LLM_BASE_URL ?? 'http://127.0.0.1:11434/v1',
    })
)
