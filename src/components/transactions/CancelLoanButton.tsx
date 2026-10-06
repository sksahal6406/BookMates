'use client'

import { useState } from 'react'
import type { PublicTransaction } from '@/lib/transactions/types'
import type { TransactionRole } from '@/lib/transactions/use-transactions'
import { useCancelLoan } from '@/lib/transactions/use-transactions'
import { useSession } from '@/components/auth/SessionProvider'
import { BORROWER_CANCEL_FEE_RATE, OWNER_CANCEL_PENALTY_POINTS } from '@/lib/transactions/constants'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

/**
 * What cancelling costs, stated before anything is charged. Mirrors the rules
 * in cancelBorrowRequest (src/lib/api/books.ts) — the server is the authority.
 */
function consequence(transaction: PublicTransaction, role: TransactionRole): string {
  const deposit = transaction.depositPoints.toLocaleString('en-IN')
  if (role === 'owner') {
    return `The borrower gets their full ${deposit}-point deposit back, and you lose ${OWNER_CANCEL_PENALTY_POINTS} points.`
  }
  if (transaction.meetupStatus === 'accepted') {
    const fee = Math.round(transaction.depositPoints * BORROWER_CANCEL_FEE_RATE)
    return `You get ${(transaction.depositPoints - fee).toLocaleString('en-IN')} points back. The ${fee}-point fee goes to the owner, since the pickup was already agreed.`
  }
  return `Your full ${deposit}-point deposit comes back. No fee, since the pickup wasn't agreed yet.`
}

/**
 * Shown on an `approved` loan until the book is handed over. Two steps: the
 * first click states the cost, and nothing is charged until the second.
 */
export function CancelLoanButton({
  transaction,
  role,
}: {
  transaction: PublicTransaction
  role: TransactionRole
}) {
  const cancel = useCancelLoan()
  const { refreshProfile } = useSession()
  const [confirming, setConfirming] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (transaction.status !== 'approved') return null

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
      >
        Cancel loan
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
      <p className="text-sm font-medium text-foreground">Cancel this loan?</p>
      <p className="mt-1 text-sm text-muted-foreground">{consequence(transaction, role)}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        This is only possible until the book is handed over.
      </p>

      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Reason (optional)</span>
        <input
          className={inputClass}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          placeholder="Shared with the other person"
        />
      </label>

      {error && <p className="mt-2 text-sm text-accent">{error}</p>}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={cancel.isPending}
          onClick={() => {
            setError(null)
            cancel.mutate(
              { transactionId: transaction.id, reason },
              {
                onSuccess: () => {
                  setConfirming(false)
                  void refreshProfile()
                },
                onError: (err) =>
                  setError(err instanceof Error ? err.message : 'Could not cancel this loan'),
              }
            )
          }}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-50"
        >
          {cancel.isPending ? 'Cancelling…' : 'Yes, cancel the loan'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          Keep it
        </button>
      </div>
    </div>
  )
}
