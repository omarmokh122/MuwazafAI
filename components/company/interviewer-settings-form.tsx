'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Lock, Play, Save, X } from 'lucide-react'
import { useNadiaVoice } from '@/components/avatar/use-nadia-voice'
import {
  INTERVIEW_LANGUAGES,
  INTERVIEW_LENGTHS,
  INTERVIEW_TONES,
  INTERVIEWER_VOICES,
  type InterviewerSettings,
} from '@/lib/company-interviewer/settings'

type Props = {
  companyName: string
  canEdit: boolean
  initial: { name: string; tagline: string | null; settings: InterviewerSettings }
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  disabled: boolean
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-[12px] font-medium text-el-dark-gray">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium ring-1 transition-colors disabled:cursor-not-allowed ${
              value === option.value
                ? 'bg-el-black text-white ring-el-black'
                : 'bg-white text-el-dark-gray ring-el-border-light hover:bg-el-near-white'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function InterviewerSettingsForm({ companyName, canEdit, initial }: Props) {
  const router = useRouter()
  const voice = useNadiaVoice()
  const [name, setName] = useState(initial.name)
  const [tagline, setTagline] = useState(initial.tagline ?? '')
  const [settings, setSettings] = useState<InterviewerSettings>(initial.settings)
  const [focusDraft, setFocusDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const update = <K extends keyof InterviewerSettings>(key: K, value: InterviewerSettings[K]) =>
    setSettings((current) => ({ ...current, [key]: value }))

  const addFocus = () => {
    const value = focusDraft.trim()
    if (value.length < 2 || settings.focusAreas.length >= 6) return
    if (!settings.focusAreas.includes(value)) update('focusAreas', [...settings.focusAreas, value.slice(0, 60)])
    setFocusDraft('')
  }

  const previewVoice = () => {
    voice.prime()
    const line =
      settings.language === 'ar'
        ? `مرحباً، أنا ${name}. سأجري معك مقابلة اليوم لصالح ${companyName}.`
        : `Hi, I'm ${name}. I'll be interviewing you today for ${companyName}.`
    void voice.speak(line, { language: settings.language === 'ar' ? 'ar' : 'en', voice: settings.voice })
  }

  const save = async () => {
    setSaving(true)
    try {
      const response = await fetch('/api/company/interviewer/settings', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), tagline: tagline.trim() || null, settings }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(data.error || 'Your interviewer could not be saved.')
      toast.success(`${name.trim()} is saved. Applicants will meet this interviewer.`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Your interviewer could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const disabled = !canEdit || saving
  const inputClass =
    'mt-1.5 h-10 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13px] text-el-black outline-none focus:ring-2 focus:ring-el-black/15 disabled:bg-el-near-white disabled:text-el-warm-gray'

  return (
    <section className="rounded-2xl bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            {companyName} · AI interviewer
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-el-black">Your interviewer</h1>
          <p className="mt-1 max-w-xl text-[13px] text-el-warm-gray">
            Every applicant to your jobs is interviewed by this interviewer. Give it a name, a voice and
            a style that fit your company.
          </p>
        </div>
        {!canEdit ? (
          <Link
            href="/billing"
            className="inline-flex items-center gap-1.5 rounded-full bg-el-near-white px-3 py-1.5 text-[11.5px] font-semibold text-el-dark-gray ring-1 ring-black/[0.05] hover:text-el-black"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Choose a plan to edit
          </Link>
        ) : null}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[12px] font-medium text-el-dark-gray">
              Interviewer name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                disabled={disabled}
                className={inputClass}
                placeholder="e.g. Sara"
              />
            </label>
            <label className="block text-[12px] font-medium text-el-dark-gray">
              Title shown to candidates
              <input
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                maxLength={160}
                disabled={disabled}
                className={inputClass}
                placeholder={`Talent partner at ${companyName}`}
              />
            </label>
          </div>

          <fieldset disabled={disabled}>
            <legend className="text-[12px] font-medium text-el-dark-gray">Voice</legend>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {INTERVIEWER_VOICES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={settings.voice === option.id}
                  onClick={() => update('voice', option.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium ring-1 transition-colors ${
                    settings.voice === option.id
                      ? 'bg-el-black text-white ring-el-black'
                      : 'bg-white text-el-dark-gray ring-el-border-light hover:bg-el-near-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
              <button
                type="button"
                onClick={previewVoice}
                disabled={name.trim().length < 2}
                className="ms-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-el-black hover:bg-el-near-white disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> Preview
              </button>
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <Segmented
              label="Interview language"
              value={settings.language}
              disabled={disabled}
              onChange={(value) => update('language', value)}
              options={(Object.keys(INTERVIEW_LANGUAGES) as Array<InterviewerSettings['language']>).map((key) => ({
                value: key,
                label: INTERVIEW_LANGUAGES[key].label,
              }))}
            />
            <Segmented
              label="Tone"
              value={settings.tone}
              disabled={disabled}
              onChange={(value) => update('tone', value)}
              options={(Object.keys(INTERVIEW_TONES) as Array<InterviewerSettings['tone']>).map((key) => ({
                value: key,
                label: INTERVIEW_TONES[key].label,
              }))}
            />
          </div>

          <Segmented
            label="Interview length"
            value={settings.length}
            disabled={disabled}
            onChange={(value) => update('length', value)}
            options={(Object.keys(INTERVIEW_LENGTHS) as Array<InterviewerSettings['length']>).map((key) => ({
              value: key,
              label: INTERVIEW_LENGTHS[key].label,
            }))}
          />

          <div>
            <p className="text-[12px] font-medium text-el-dark-gray">
              Focus areas <span className="text-el-warm-gray">(up to 6, covered in every interview)</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {settings.focusAreas.map((area) => (
                <span
                  key={area}
                  className="inline-flex items-center gap-1 rounded-full bg-el-near-white px-2.5 py-1 text-[12px] text-el-black ring-1 ring-black/[0.05]"
                >
                  {area}
                  {canEdit ? (
                    <button
                      type="button"
                      aria-label={`Remove ${area}`}
                      onClick={() => update('focusAreas', settings.focusAreas.filter((item) => item !== area))}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null}
                </span>
              ))}
            </div>
            {settings.focusAreas.length < 6 ? (
              <input
                value={focusDraft}
                onChange={(event) => setFocusDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ',') {
                    event.preventDefault()
                    addFocus()
                  }
                }}
                onBlur={addFocus}
                maxLength={60}
                disabled={disabled}
                className={inputClass}
                placeholder="e.g. Customer empathy, SQL, ownership. Press Enter to add."
              />
            ) : null}
          </div>

          <label className="block text-[12px] font-medium text-el-dark-gray">
            Opening line <span className="text-el-warm-gray">(optional)</span>
            <textarea
              value={settings.greeting}
              onChange={(event) => update('greeting', event.target.value)}
              maxLength={240}
              rows={2}
              disabled={disabled}
              className={`${inputClass} h-auto py-2`}
              placeholder={`Welcome to ${companyName}! Thanks for applying.`}
            />
          </label>

          {canEdit ? (
            <button
              type="button"
              onClick={save}
              disabled={saving || name.trim().length < 2}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-el-black px-5 text-[13px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" /> {saving ? 'Saving…' : 'Save interviewer'}
            </button>
          ) : null}
        </div>

        {/* What candidates see when the call starts. */}
        <div>
          <p className="text-[12px] font-medium text-el-dark-gray">Candidates will see</p>
          <div className="relative mt-1.5 aspect-[4/5] overflow-hidden rounded-2xl bg-[#0e0e15]">
            <Image
              src="/images/avatar/nadia/nadia-neutral.jpg"
              alt=""
              fill
              sizes="280px"
              className="object-cover object-[50%_22%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <p className="truncate text-[15px] font-semibold">{name.trim() || 'Interviewer'}</p>
              <p className="truncate text-[11.5px] text-white/70">
                {tagline.trim() || `Interviewing for ${companyName}`}
              </p>
              <p className="mt-2 text-[10.5px] text-white/60">
                {INTERVIEW_LANGUAGES[settings.language].label} · {INTERVIEW_TONES[settings.tone].label} ·{' '}
                {INTERVIEW_LENGTHS[settings.length].turns} questions
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
