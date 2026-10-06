'use client'

import { useState } from 'react'
import { MailCheck } from 'lucide-react'

/**
 * Shown to signed-in accounts whose email isn't verified yet. Browsing still
 * works; the banner explains what's waiting on verification and offers a resend.
 */
export function VerifyEmailBanner() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)

  async function resend() {
    setState('sending')
    setMessage(null)
    const res = await fetch('/api/auth/resend-verification', { method: 'POST', credentials: 'include' })
    if (res.ok) {
      setState('sent')
      setMessage('We sent a new link. Check your inbox and spam folder.')
    } else {
      const body = await res.json().catch(() => null)
      setState('error')
      setMessage(body?.error ?? 'Could not send the email right now')
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="text-sm font-medium text-foreground">Verify your email to list and borrow books</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            You can browse everything in the meantime.
            {message && <span className={`ml-1 ${state === 'error' ? 'text-accent' : 'text-secondary'}`}>{message}</span>}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={resend}
        disabled={state === 'sending' || state === 'sent'}
        className="shrink-0 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
      >
        {state === 'sending' ? 'Sending…' : 'Resend link'}
      </button>
    </div>
  )
}
