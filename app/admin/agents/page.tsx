import { loadAgentConfig } from '@/lib/agents/store'
import { AgentsEditor } from '@/components/admin/agents-editor'

export const dynamic = 'force-dynamic'

export default async function AdminAgentsPage() {
  const agent = await loadAgentConfig()
  const storage = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? 'upstash'
    : 'memory'

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          Agent control
        </p>
        <h1 className="mt-1 text-[24px] font-semibold tracking-tight">Agents on the public site</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-el-dark-gray">
          Every interactive agent your users meet is governed here. Changes go live immediately on
          the main website.
        </p>
      </div>

      <AgentsEditor initialAgent={agent} storage={storage} />
    </div>
  )
}
