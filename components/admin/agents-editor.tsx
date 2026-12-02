'use client'

import { useState } from 'react'
import { Loader2, Save, ShieldCheck, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import type { AgentConfig, AgentLanguage } from '@/lib/agents/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const textareaClass =
  'w-full rounded-xl border border-el-border-light bg-white px-3 py-2.5 text-[13px] leading-relaxed text-el-black shadow-none outline-none focus-visible:ring-2 focus-visible:ring-el-black/20'

const selectClass =
  'h-10 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13px] text-el-black outline-none focus-visible:ring-2 focus-visible:ring-el-black/20'

export function AgentsEditor({
  initialAgent,
  storage,
}: {
  initialAgent: AgentConfig
  storage: 'upstash' | 'memory'
}) {
  const [agent, setAgent] = useState<AgentConfig>(initialAgent)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const update = <K extends keyof AgentConfig>(key: K, value: AgentConfig[K]) => {
    setAgent((current) => ({ ...current, [key]: value }))
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      const response = await fetch('/api/admin/agents', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: agent.name,
          tagline: agent.tagline,
          enabled: agent.enabled,
          persona: agent.persona,
          language: agent.language,
          voiceRate: agent.voiceRate,
          maxTurns: agent.maxTurns,
        }),
      })

      const data = (await response.json().catch(() => ({}))) as {
        agent?: AgentConfig
        error?: string
      }

      if (!response.ok || !data.agent) {
        setError(data.error || 'Could not save the agent. Please try again.')
        return
      }

      setAgent(data.agent)
      toast.success('Agent updated. The main site now uses these settings.')
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="grid gap-4 lg:grid-cols-5">
      <section className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold">Interview avatar</h2>
            <p className="text-[12px] text-el-warm-gray">
              Shown to every signed-in user at Interview with avatar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => update('enabled', !agent.enabled)}
            aria-pressed={agent.enabled}
            className={
              agent.enabled
                ? 'rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700'
                : 'rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-red-600'
            }
          >
            {agent.enabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="agent-name" className="text-[12.5px] font-medium">
              Display name
            </Label>
            <Input
              id="agent-name"
              value={agent.name}
              onChange={(event) => update('name', event.target.value)}
              maxLength={80}
              className="h-10 rounded-xl border-el-border-light text-[13px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agent-tagline" className="text-[12.5px] font-medium">
              Tagline
            </Label>
            <Input
              id="agent-tagline"
              value={agent.tagline}
              onChange={(event) => update('tagline', event.target.value)}
              maxLength={160}
              className="h-10 rounded-xl border-el-border-light text-[13px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agent-persona" className="text-[12.5px] font-medium">
              Persona & interview instructions
            </Label>
            <textarea
              id="agent-persona"
              value={agent.persona}
              onChange={(event) => update('persona', event.target.value)}
              rows={9}
              maxLength={4000}
              className={textareaClass}
            />
            <p className="text-[11px] text-el-warm-gray">
              Governs tone, focus, and closing behaviour. {agent.persona.length}/4000 characters.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="agent-language" className="text-[12.5px] font-medium">
                Voice language
              </Label>
              <select
                id="agent-language"
                value={agent.language}
                onChange={(event) => update('language', event.target.value as AgentLanguage)}
                className={selectClass}
              >
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agent-turns" className="text-[12.5px] font-medium">
                Questions: {agent.maxTurns}
              </Label>
              <input
                id="agent-turns"
                type="range"
                min={3}
                max={10}
                step={1}
                value={agent.maxTurns}
                onChange={(event) => update('maxTurns', Number(event.target.value))}
                className="mt-3 w-full accent-black"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agent-rate" className="text-[12.5px] font-medium">
                Voice speed: {agent.voiceRate.toFixed(2)}x
              </Label>
              <input
                id="agent-rate"
                type="range"
                min={0.6}
                max={1.4}
                step={0.05}
                value={agent.voiceRate}
                onChange={(event) => update('voiceRate', Number(event.target.value))}
                className="mt-3 w-full accent-black"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
          >
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-[#0b0b0c] px-4 text-[12.5px] font-semibold text-white shadow-none hover:bg-el-dark-gray disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="me-2 h-4 w-4" aria-hidden="true" />
            )}
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
          <span className="text-[11px] text-el-warm-gray">
            {storage === 'upstash'
              ? 'Persisted in Upstash — shared across deployments.'
              : 'Ephemeral memory only — configure Upstash to persist.'}
          </span>
        </div>
      </section>

      <aside className="space-y-3 lg:col-span-2">
        <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <h3 className="text-[14px] font-semibold">Live preview</h3>
          <div className="mt-3 rounded-2xl bg-[#0b0b0c] p-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[13px] font-semibold">
                {agent.name.trim().charAt(0).toUpperCase() || 'A'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold">{agent.name || 'Agent name'}</p>
                <p className="line-clamp-2 text-[11.5px] text-white/55">
                  {agent.tagline || 'Agent tagline'}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-[11.5px] text-white/60">
              <p>
                {agent.enabled ? 'Accepting interviews' : 'Temporarily unavailable'} ·{' '}
                {agent.language === 'ar' ? 'Arabic' : 'English'} voice · {agent.maxTurns} questions
              </p>
              <p className="rounded-lg bg-white/[0.06] px-3 py-2 italic text-white/70">
                “Tell me about a time you shipped something under pressure.”
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-el-card ring-1 ring-black/[0.03]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-el-dark-gray" aria-hidden="true" />
            <h3 className="text-[14px] font-semibold">How it is used</h3>
          </div>
          <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-el-dark-gray">
            <li>Persona becomes the interviewer system prompt.</li>
            <li>Voice language and speed drive speech playback.</li>
            <li>Question count caps each live session.</li>
            <li>Disabling hides the agent from all users instantly.</li>
          </ul>
          <p className="mt-3 border-t border-black/[0.05] pt-3 text-[11px] text-el-warm-gray">
            Workflows, tools, and run traces live in Agent Studio.
          </p>
        </div>
      </aside>
    </form>
  )
}
