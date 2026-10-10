'use client'

import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useSession } from '@/components/auth/SessionProvider'
import { useApproveBorrow, useDeclineBorrow, useMyTransactions } from '@/lib/transactions/use-transactions'
import { TransactionCard } from '@/components/transactions/TransactionCard'
import { MeetupCard } from '@/components/transactions/MeetupCard'
import { HandoffCard } from '@/components/transactions/HandoffCard'
import { ReviewPanel } from '@/components/reviews/ReviewPanel'
import { CancelLoanButton } from '@/components/transactions/CancelLoanButton'

export default function LendingPage() {
  const { profile } = useSession()
  const query = useMyTransactions('owner')
  const approveBorrow = useApproveBorrow()
  const declineBorrow = useDeclineBorrow()
  const [error, setError] = useState<string | null>(null)
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' })

  if (!profile) return null

  const transactions = query.data?.transactions ?? []

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Lending Requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve requests and agree on a pickup spot with each borrower.
        </p>
      </header>

      {query.isError ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">We couldn&apos;t load your requests.</p>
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
            No requests yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Once someone requests one of your books, it&apos;ll show up here.
          </p>
        </div>
      ) : (
        <div ref={listRef} className="space-y-4">
          {error && <p className="text-sm text-accent">{error}</p>}
          {transactions.map((transaction) => (
            <TransactionCard key={transaction.id} transaction={transaction} role="owner">
              {transaction.status === 'requested' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      approveBorrow.mutate(
                        { transactionId: transaction.id },
                        {
                          onError: (err) =>
                            setError(err instanceof Error ? err.message : 'Could not approve'),
                        }
                      )
                    }}
                    disabled={approveBorrow.isPending || declineBorrow.isPending}
                    className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      declineBorrow.mutate(
                        { transactionId: transaction.id },
                        {
                          onError: (err) =>
                            setError(err instanceof Error ? err.message : 'Could not decline'),
                        }
                      )
                    }}
                    disabled={approveBorrow.isPending || declineBorrow.isPending}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              )}
              <MeetupCard transaction={transaction} viewerId={profile.id} />
              <HandoffCard transaction={transaction} role="owner" />
              <CancelLoanButton transaction={transaction} role="owner" />
              <ReviewPanel transaction={transaction} role="owner" />
            </TransactionCard>
          ))}
        </div>
      )}
    </div>
  )
}
