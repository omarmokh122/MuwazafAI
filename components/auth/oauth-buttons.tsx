'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Provider = 'google' | 'apple'

const LABELS: Record<Provider, string> = {
  google: 'Google',
  apple: 'Apple',
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.24 7.24 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16.37 12.7c.03 2.7 2.36 3.6 2.39 3.61-.02.06-.37 1.28-1.23 2.53-.74 1.08-1.51 2.16-2.72 2.18-1.19.02-1.57-.7-2.93-.7-1.36 0-1.78.68-2.9.72-1.17.04-2.06-1.17-2.8-2.24-1.52-2.2-2.69-6.22-1.12-8.94.78-1.35 2.17-2.2 3.68-2.22 1.15-.02 2.23.77 2.93.77.7 0 2.01-.95 3.38-.81.58.02 2.2.23 3.24 1.75-.08.05-1.93 1.13-1.92 3.35ZM14.29 3.9c.62-.75 1.03-1.8.92-2.85-.89.04-1.97.59-2.6 1.34-.57.66-1.07 1.72-.94 2.74 1 .08 2.01-.51 2.62-1.23Z"
      />
    </svg>
  )
}

export function OAuthButtons({
  redirectTo = '/dashboard',
  onError,
  disabled,
}: {
  redirectTo?: string
  onError?: (message: string) => void
  disabled?: boolean
}) {
  const [busy, setBusy] = useState<Provider | null>(null)

  const start = async (provider: Provider) => {
    const supabase = createClient()
    if (!supabase) {
      onError?.('Social sign-in is not configured on this deployment yet.')
      return
    }

    setBusy(provider)
    try {
      const query = new URLSearchParams({ next: redirectTo }).toString()
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback?${query}` },
      })

      if (error) {
        setBusy(null)
        onError?.(
          `${LABELS[provider]} sign-in is not enabled yet. Turn on the ${LABELS[provider]} provider in Supabase to activate it.`
        )
      }
    } catch {
      setBusy(null)
      onError?.(`We could not start ${LABELS[provider]} sign-in. Please try again.`)
    }
  }

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {(['google', 'apple'] as Provider[]).map((provider) => (
        <button
          key={provider}
          type="button"
          onClick={() => start(provider)}
          disabled={disabled || busy !== null}
          className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-el-border-light bg-white text-[13px] font-medium text-el-black transition-colors hover:bg-el-near-white disabled:opacity-60"
        >
          {busy === provider ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : provider === 'google' ? (
            <GoogleMark />
          ) : (
            <AppleMark />
          )}
          Continue with {LABELS[provider]}
        </button>
      ))}
    </div>
  )
}
