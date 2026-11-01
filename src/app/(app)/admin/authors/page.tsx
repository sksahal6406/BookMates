'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSession } from '@/components/auth/SessionProvider'
import { useAdminAuthors, useSetAuthorStatus } from '@/lib/authors/use-admin-authors'
import type { AuthorStatus } from '@prisma/client'

const TABS: { label: string; value: AuthorStatus | undefined }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Unpublished', value: 'unpublished' },
  { label: 'All', value: undefined },
]

export default function AdminAuthorsPage() {
  const { profile, loading } = useSession()
  const [tab, setTab] = useState<AuthorStatus | undefined>('pending')
  const query = useAdminAuthors(tab)
  const setStatus = useSetAuthorStatus()

  if (loading) return null
  if (!profile?.isAdmin) {
    return <p className="text-sm text-muted-foreground">You don&apos;t have access to this page.</p>
  }

  const authors = query.data?.authors ?? []

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">Authors</h1>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={() => setTab(t.value)}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
              tab === t.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : authors.length === 0 ? (
        <p className="text-sm text-muted-foreground">No authors in this view.</p>
      ) : (
        <div className="space-y-3">
          {authors.map((author) => (
            <div key={author.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/admin/authors/${author.id}`}
                    className="font-display text-base font-semibold text-foreground hover:text-primary"
                  >
                    {author.displayName}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {author.status} · {author.works.length} work{author.works.length === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {author.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => setStatus.mutate({ authorId: author.id, status: 'approved' })}
                      className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-accent"
                    >
                      Approve
                    </button>
                  )}
                  {author.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() =>
                        setStatus.mutate({
                          authorId: author.id,
                          status: 'rejected',
                          rejectionReason: 'Does not meet directory guidelines.',
                        })
                      }
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                    >
                      Reject
                    </button>
                  )}
                  {author.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => setStatus.mutate({ authorId: author.id, status: 'unpublished' })}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                    >
                      Unpublish
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
