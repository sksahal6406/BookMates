'use client'

import { AlertCircle } from 'lucide-react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useSession } from '@/components/auth/SessionProvider'
import { useCancelBorrow, useMyTransactions } from '@/lib/transactions/use-transactions'
import { TransactionCard } from '@/components/transactions/TransactionCard'
import { MeetupCard } from '@/components/transactions/MeetupCard'
import { HandoffCard } from '@/components/transactions/HandoffCard'
import { OwnerRatingPanel, ReviewPanel } from '@/components/reviews/ReviewPanel'
import { CancelLoanButton } from '@/components/transactions/CancelLoanButton'

export default function BorrowingPage() {
  const { profile } = useSession()
  const query = useMyTransactions('borrower')
  const cancelBorrow = useCancelBorrow()
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' })

  if (!profile) return null

  const transactions = query.data?.transactions ?? []

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          My Borrowings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track books you&apos;ve requested or are currently reading.
        </p>
      </header>

      {query.isError ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            We couldn&apos;t load your borrowings.
          </p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            Try again
          </button>
        </div>
      ) : query.isPending ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">
            You haven&apos;t requested any books yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Head to Discover to find a book nearby and send a request.
          </p>
        </div>
      ) : (
        <div ref={listRef} className="space-y-4">
          {transactions.map((transaction) => (
            <TransactionCard key={transaction.id} transaction={transaction} role="borrower">
              {transaction.status === 'requested' && (
                <button
                  type="button"
                  onClick={() => cancelBorrow.mutate({ transactionId: transaction.id })}
                  disabled={cancelBorrow.isPending}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Cancel request
                </button>
              )}
              <MeetupCard transaction={transaction} viewerId={profile.id} />
              <HandoffCard transaction={transaction} role="borrower" />
              <CancelLoanButton transaction={transaction} role="borrower" />
              <ReviewPanel transaction={transaction} role="borrower" />
              <OwnerRatingPanel transaction={transaction} />
            </TransactionCard>
          ))}
        </div>
      )}
    </div>
  )
}
