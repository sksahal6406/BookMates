'use client'

import Link from 'next/link'
import { useSession } from '@/components/auth/SessionProvider'
import { useMyAuthor } from '@/lib/authors/use-author'
import { AuthorProfileEditor } from '@/components/author/AuthorProfileEditor'
import { WorksManager } from '@/components/author/WorksManager'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending review',
  approved: 'Live in the directory',
  rejected: 'Not approved',
  unpublished: 'Unpublished',
}

export default function AuthorDashboardPage() {
  const { profile } = useSession()
  const query = useMyAuthor()

  if (!profile) return null

  if (query.isPending) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const author = query.data?.author

  if (!author) {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Become an author
        </h1>
        <p className="text-sm text-muted-foreground">
          You haven&apos;t applied to be listed in the Ahmedabad Authors directory yet.
        </p>
        <Link
          href="/author/apply"
          className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
        >
          Apply now
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Author profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{STATUS_LABELS[author.status]}</p>
        {author.status === 'rejected' && author.rejectionReason && (
          <p className="mt-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-foreground">
            {author.rejectionReason}
          </p>
        )}
        {author.status === 'approved' && (
          <Link
            href={`/authors/${author.slug}`}
            className="mt-2 inline-block text-sm font-medium text-primary hover:text-accent"
          >
            View your public page →
          </Link>
        )}
      </header>

      <AuthorProfileEditor author={author} />
      <WorksManager works={author.works} />
    </div>
  )
}
