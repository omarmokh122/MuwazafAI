'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, FileSearch, Loader2, Send, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { ApplicationStatus } from '@/lib/jobs/types'

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview: 'Interview stage',
  rejected: 'Not selected',
  offer: 'Offer',
}

export function ApplyForm({
  jobId,
  applied,
  applicationStatus,
  demo,
}: {
  jobId: string
  applied: boolean
  applicationStatus: ApplicationStatus | null
  demo: boolean
}) {
  const [coverLetter, setCoverLetter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(applied)

  const handleApply = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch(`/api/jobs/${jobId}/apply`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverLetter: coverLetter.trim() || undefined }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(data.error || 'We could not submit your application. Please try again.')
        return
      }

      setSubmitted(true)
    } catch {
      setError('We could not submit your application. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (demo) {
    return (
      <div className="space-y-3">
        <p className="text-[13px] leading-relaxed text-el-dark-gray">
          Demo sessions can browse the job board. Create a free account to apply, or sign in
          with your email.
        </p>
        <Button asChild className="h-11 w-full rounded-xl bg-el-black text-[13.5px] font-semibold text-white hover:bg-el-dark-gray">
          <Link href="/signup">Create an account</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full rounded-xl border-el-border-light text-[13.5px]">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Application submitted
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-emerald-800/80">
          {applicationStatus
            ? `Current stage: ${STATUS_LABELS[applicationStatus]}.`
            : 'The company will review your details and reach out about next steps.'}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleApply} className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
          {error}
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="cover-letter" className="text-[13px] font-medium text-el-black">
          Message to the company <span className="font-normal text-el-warm-gray">(optional)</span>
        </Label>
        <Textarea
          id="cover-letter"
          value={coverLetter}
          onChange={(event) => setCoverLetter(event.target.value)}
          placeholder="A short note on why you are a strong fit for this role…"
          rows={5}
          maxLength={6000}
          className="rounded-xl border-el-border-light bg-white text-[13.5px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
        />
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        className="h-11 w-full rounded-xl bg-el-black text-[13.5px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-60"
      >
        {isLoading ? (
          <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="me-2 h-4 w-4" aria-hidden="true" />
        )}
        Apply for this role
      </Button>

      <div className="grid gap-2">
        <Button asChild variant="outline" className="h-10 w-full justify-start rounded-xl border-el-border-light text-[12.5px] font-medium">
          <Link href={`/scout?job=${jobId}`}>
            <FileSearch className="me-2 h-4 w-4" aria-hidden="true" />
            Match my CV to this job
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-10 w-full justify-start rounded-xl border-el-border-light text-[12.5px] font-medium">
          <Link href={`/application?job=${jobId}`}>
            <Sparkles className="me-2 h-4 w-4" aria-hidden="true" />
            Draft a cover letter for this job
          </Link>
        </Button>
      </div>
    </form>
  )
}
