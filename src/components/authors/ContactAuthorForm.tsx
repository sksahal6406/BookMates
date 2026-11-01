'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

export function ContactAuthorForm({
  authorId,
  isLoggedIn,
  works,
}: {
  authorId: string
  isLoggedIn: boolean
  works: { id: string; title: string }[]
}) {
  const [message, setMessage] = useState('')
  const [workId, setWorkId] = useState('')
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sent' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (!isLoggedIn) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Link href="/auth/login" className="font-medium text-primary hover:text-accent">
          Log in
        </Link>{' '}
        to contact this author.
      </p>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSending(true)
    setError(null)
    try {
      const res = await fetch(`/api/authors/${authorId}/contact`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, workId: workId || undefined }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error ?? 'Could not send your message')
      }
      setStatus('sent')
      setMessage('')
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Could not send your message')
    } finally {
      setSending(false)
    }
  }

  if (status === 'sent') {
    return (
      <p className="rounded-xl border border-secondary/40 bg-secondary/10 px-4 py-3 text-sm text-foreground">
        Your message is on its way.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {works.length > 0 && (
        <select value={workId} onChange={(e) => setWorkId(e.target.value)} className={inputClass}>
          <option value="">General message</option>
          {works.map((work) => (
            <option key={work.id} value={work.id}>
              About &ldquo;{work.title}&rdquo;
            </option>
          ))}
        </select>
      )}
      <textarea
        className={inputClass}
        rows={4}
        maxLength={2000}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Write your message…"
      />
      {error && <p className="text-sm text-accent">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  )
}
