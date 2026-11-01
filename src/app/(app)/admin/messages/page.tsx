'use client'

import { useSession } from '@/components/auth/SessionProvider'
import { useAdminMessages } from '@/lib/authors/use-admin-authors'

export default function AdminMessagesPage() {
  const { profile, loading } = useSession()
  const query = useAdminMessages()

  if (loading) return null
  if (!profile?.isAdmin) {
    return <p className="text-sm text-muted-foreground">You don&apos;t have access to this page.</p>
  }

  const messages = query.data?.messages ?? []

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
        Contact messages
      </h1>
      <p className="text-sm text-muted-foreground">
        Every message relayed to an author, for spotting abuse.
      </p>

      {query.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">No messages yet.</p>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {m.fromUser.name ?? m.fromUser.email} → {m.author.displayName}
                  {m.work ? ` (about "${m.work.title}")` : ''}
                </span>
                <span>
                  {new Date(m.createdAt).toLocaleString()} ·{' '}
                  <span className={m.deliveryStatus === 'failed' ? 'text-accent' : ''}>
                    {m.deliveryStatus}
                  </span>
                </span>
              </div>
              <p className="mt-2 text-sm text-foreground">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
