'use client'

import { use, useState } from 'react'
import Link from 'next/link'
import { useSession } from '@/components/auth/SessionProvider'
import { useAdminAuthors, useSetAuthorStatus } from '@/lib/authors/use-admin-authors'
import { WORK_TYPE_LABELS } from '@/lib/authors/options'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

export default function AdminAuthorDetailPage({ params }: { params: Promise<{ authorId: string }> }) {
  const { authorId } = use(params)
  const { profile, loading } = useSession()
  const query = useAdminAuthors()
  const setStatus = useSetAuthorStatus()
  const [rejectionReason, setRejectionReason] = useState('')
  const [displayName, setDisplayName] = useState<string | null>(null)
  const [bio, setBio] = useState<string | null>(null)

  if (loading) return null
  if (!profile?.isAdmin) {
    return <p className="text-sm text-muted-foreground">You don&apos;t have access to this page.</p>
  }
  if (query.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>

  const author = query.data?.authors.find((a) => a.id === authorId)
  if (!author) return <p className="text-sm text-muted-foreground">Author not found.</p>

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/admin/authors" className="text-sm font-medium text-primary hover:text-accent">
        ← Back to authors
      </Link>

      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          {author.displayName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {author.status} · applied {new Date(author.createdAt).toLocaleDateString()}
        </p>
      </header>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Name</span>
          <input
            className={inputClass}
            defaultValue={author.displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Bio</span>
          <textarea
            className={inputClass}
            rows={4}
            defaultValue={author.bio ?? ''}
            onChange={(e) => setBio(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={() =>
            setStatus.mutate({
              authorId: author.id,
              profile: {
                ...(displayName !== null ? { displayName } : {}),
                ...(bio !== null ? { bio } : {}),
              },
            })
          }
          disabled={setStatus.isPending}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
        >
          Save edits
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">Status</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatus.mutate({ authorId: author.id, status: 'approved' })}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setStatus.mutate({ authorId: author.id, status: 'unpublished' })}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            Unpublish
          </button>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Rejection reason</span>
          <textarea
            className={inputClass}
            rows={2}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Shown to the applicant"
          />
        </label>
        <button
          type="button"
          onClick={() => setStatus.mutate({ authorId: author.id, status: 'rejected', rejectionReason })}
          className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          Reject
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold text-foreground">Works</h2>
        {author.works.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No works yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {author.works.map((work) => (
              <li key={work.id} className="text-sm text-foreground">
                <span className="text-xs uppercase text-muted-foreground">{WORK_TYPE_LABELS[work.type]}</span>{' '}
                {work.title}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
