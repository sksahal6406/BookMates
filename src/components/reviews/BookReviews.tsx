'use client'

import { useState } from 'react'
import { Flag } from 'lucide-react'
import { useBookReviews } from '@/lib/reviews/use-book-reviews'
import { useReportReview } from '@/lib/transactions/use-transactions'
import { StarDisplay } from './StarRating'

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' })
}

/** The reviews section on a book's page: average, the list, owner replies, and reporting. */
export function BookReviews({
  bookId,
  ratingAvg,
  ratingCount,
}: {
  bookId: string
  ratingAvg: number | null
  ratingCount: number
}) {
  const reviews = useBookReviews(bookId)
  const report = useReportReview()
  const [reported, setReported] = useState<Set<string>>(new Set())
  const [reportError, setReportError] = useState<string | null>(null)

  return (
    <section className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-foreground">Reader reviews</h2>
        {ratingAvg !== null && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <StarDisplay value={ratingAvg} />
            {ratingAvg.toFixed(1)} · {ratingCount} {ratingCount === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>

      {reviews.isPending ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-muted" />
      ) : reviews.isError ? (
        <p className="mt-4 text-sm text-muted-foreground">Reviews couldn&apos;t be loaded right now.</p>
      ) : reviews.data.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          No reviews yet. The first one comes after someone returns this book.
        </p>
      ) : (
        <>
        {reportError && <p className="mt-4 text-sm text-accent">{reportError}</p>}
        <ul className="mt-4 space-y-3">
          {reviews.data.map((review) => (
            <li key={review.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <StarDisplay value={review.rating} />
                  <span className="text-sm font-medium text-foreground">{review.reviewerName}</span>
                </div>
                <span className="text-xs text-muted-foreground">{formatDay(review.createdAt)}</span>
              </div>
              {review.comment && <p className="mt-2 text-sm text-foreground">{review.comment}</p>}
              {review.ownerReply && (
                <div className="mt-3 rounded-lg bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground">Reply from the owner</p>
                  <p className="mt-1 text-sm text-foreground">{review.ownerReply}</p>
                </div>
              )}
              <div className="mt-3 flex justify-end">
                {reported.has(review.id) ? (
                  <span className="text-xs text-muted-foreground">Reported — thanks</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReportError(null)
                      report.mutate(review.id, {
                        onSuccess: () => setReported((prev) => new Set(prev).add(review.id)),
                        onError: (err) =>
                          setReportError(err instanceof Error ? err.message : 'Could not send your report'),
                      })
                    }}
                    disabled={report.isPending}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent"
                  >
                    <Flag className="h-3 w-3" aria-hidden />
                    Report
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  )
}
