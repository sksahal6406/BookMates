'use client'

import { useState } from 'react'
import type { PublicTransaction } from '@/lib/transactions/types'
import {
  useRateOwner,
  useReplyToReview,
  useSubmitBookReview,
  type TransactionRole,
} from '@/lib/transactions/use-transactions'
import { StarDisplay, StarPicker } from './StarRating'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

function formatDay(iso: string | Date): string {
  return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' })
}

/**
 * Shown on a `returned` loan. The borrower rates the book; the owner can
 * reply once to the review that came in.
 */
export function ReviewPanel({
  transaction,
  role,
}: {
  transaction: PublicTransaction
  role: TransactionRole
}) {
  if (transaction.status !== 'returned') return null
  return role === 'borrower' ? (
    <BorrowerReview transaction={transaction} />
  ) : (
    <OwnerReply transaction={transaction} />
  )
}

function BorrowerReview({ transaction }: { transaction: PublicTransaction }) {
  const submit = useSubmitBookReview()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const review = transaction.review
  if (review) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your review</p>
        <div className="mt-1 flex items-center gap-2">
          <StarDisplay value={review.rating} />
          <span className="text-xs text-muted-foreground">{formatDay(review.createdAt)}</span>
        </div>
        {review.comment && <p className="mt-2 text-sm text-foreground">{review.comment}</p>}
        {review.ownerReply && (
          <div className="mt-3 rounded-lg bg-card p-3">
            <p className="text-xs font-medium text-muted-foreground">Owner replied</p>
            <p className="mt-1 text-sm text-foreground">{review.ownerReply}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <form
      className="rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (rating === 0) {
          setError('Pick a star rating first')
          return
        }
        setError(null)
        submit.mutate(
          { transactionId: transaction.id, rating, comment },
          { onError: (err) => setError(err instanceof Error ? err.message : 'Could not post your review') }
        )
      }}
    >
      <p className="text-sm font-medium text-foreground">How was {transaction.book.title}?</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Your review appears on the book straight away, so other readers can see it.
      </p>
      <div className="mt-3">
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Comment (optional)</span>
        <textarea
          className={`${inputClass} min-h-20`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          placeholder="Condition, how it read, anything the next borrower should know"
        />
      </label>
      {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      <button
        type="submit"
        disabled={submit.isPending}
        className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {submit.isPending ? 'Posting…' : 'Post review'}
      </button>
    </form>
  )
}

/**
 * Shown to the borrower on a `returned` loan: rates their experience with the
 * book's owner (pickup, communication, condition of the handoff) — separate
 * from the book review above. One rating per loan.
 */
export function OwnerRatingPanel({ transaction }: { transaction: PublicTransaction }) {
  const rateOwner = useRateOwner()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (transaction.status !== 'returned') return null

  if (transaction.ownerRating !== null) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Your rating of {transaction.owner.name ?? 'the owner'}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <StarDisplay value={transaction.ownerRating} />
        </div>
        {transaction.ownerReview && (
          <p className="mt-2 text-sm text-foreground">{transaction.ownerReview}</p>
        )}
      </div>
    )
  }

  return (
    <form
      className="rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (rating === 0) {
          setError('Pick a star rating first')
          return
        }
        setError(null)
        rateOwner.mutate(
          { transactionId: transaction.id, rating, comment },
          { onError: (err) => setError(err instanceof Error ? err.message : 'Could not post your rating') }
        )
      }}
    >
      <p className="text-sm font-medium text-foreground">
        How was your experience with {transaction.owner.name ?? 'the owner'}?
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Rate the pickup, communication, and handoff — this is separate from your book review.
      </p>
      <div className="mt-3">
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Comment (optional)</span>
        <textarea
          className={`${inputClass} min-h-20`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          placeholder="Easy to coordinate with, on time, book matched the listing..."
        />
      </label>
      {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      <button
        type="submit"
        disabled={rateOwner.isPending}
        className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {rateOwner.isPending ? 'Posting…' : 'Rate owner'}
      </button>
    </form>
  )
}

function OwnerReply({ transaction }: { transaction: PublicTransaction }) {
  const reply = useReplyToReview()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const review = transaction.review
  if (!review) return null

  if (review.ownerReply) {
    return (
      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your reply</p>
        <p className="mt-1 text-sm text-foreground">{review.ownerReply}</p>
      </div>
    )
  }

  return (
    <form
      className="rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        reply.mutate(
          { reviewId: review.id, reply: text },
          { onError: (err) => setError(err instanceof Error ? err.message : 'Could not post your reply') }
        )
      }}
    >
      <p className="text-sm font-medium text-foreground">
        Reply to the review ({review.rating}/5)
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        You can reply once. Replies stay on the book&apos;s page.
      </p>
      <textarea
        className={`${inputClass} mt-3 min-h-20`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        placeholder="Thanks for taking care of it, or a note on the condition"
      />
      {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      <button
        type="submit"
        disabled={reply.isPending || !text.trim()}
        className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {reply.isPending ? 'Posting…' : 'Post reply'}
      </button>
    </form>
  )
}
