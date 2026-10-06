'use client'

import { useState } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'
import type { HandoffKind } from '@prisma/client'
import type { PublicTransaction, ReturnSettlement } from '@/lib/transactions/types'
import {
  useGenerateHandoffCode,
  useHandoffCodes,
  useRedeemHandoffCode,
  type TransactionRole,
} from '@/lib/transactions/use-transactions'
import { HANDOFF_COPY, pendingHandoffKind } from '@/lib/transactions/handoff'
import { useSession } from '@/components/auth/SessionProvider'
import { useToast } from '@/hooks/use-toast'

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

function settlementSummary(settlement: ReturnSettlement): string {
  const parts = [`${settlement.refund.toLocaleString('en-IN')} pts deposit released`]
  if (settlement.borrowerBonus > 0) {
    parts.push(`+${settlement.borrowerBonus.toLocaleString('en-IN')} pts on-time bonus`)
  }
  if (settlement.penalty > 0) {
    parts.push(
      `−${settlement.penalty.toLocaleString('en-IN')} pts late fee (${settlement.lateDays} ${
        settlement.lateDays === 1 ? 'day' : 'days'
      } over)`
    )
  } else if (!settlement.onTime) {
    parts.push('just past the due date, so no bonus this time')
  }
  if (settlement.bonusesCapped) {
    parts.push('bonus paused — too many recent loans with this person')
  }
  return parts.join(' · ')
}

/**
 * Owner side: mints the code and shows it once.
 *
 * The plain code only exists in this component's state — the server keeps just
 * a hash — so leaving the page means generating a new one. That's deliberate:
 * a code that can be re-read later is a code that outlives the handoff.
 */
function OwnerHandoffPanel({
  transaction,
  kind,
}: {
  transaction: PublicTransaction
  kind: HandoffKind
}) {
  const generate = useGenerateHandoffCode()
  const codes = useHandoffCodes(transaction.id, true)
  const [code, setCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const copy = HANDOFF_COPY[kind]
  const meta = codes.data?.codes.find((c) => c.kind === kind) ?? null
  const hasLiveCode = Boolean(meta && !meta.expired && !meta.locked)

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <KeyRound className="h-4 w-4 text-primary" aria-hidden />
        {copy.ownerTitle}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{copy.ownerHint}</p>

      {code ? (
        <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xl font-semibold tracking-[0.2em] text-foreground">
              {code}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  .writeText(code)
                  .then(() => {
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  })
                  .catch(() => setError('Could not copy — note the code down instead'))
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-secondary" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Shown only once. Give it to {transaction.borrower.name || 'the borrower'} with the book —
            if you lose it, generate a new one.
            {meta && ` Expires ${formatWhen(meta.expiresAt)}.`}
          </p>
        </div>
      ) : meta?.locked ? (
        <p className="mt-3 text-sm text-accent">
          The last code was locked after too many wrong attempts. Generate a new one.
        </p>
      ) : meta?.expired ? (
        <p className="mt-3 text-sm text-muted-foreground">
          The last code expired on {formatWhen(meta.expiresAt)}.
        </p>
      ) : meta ? (
        <p className="mt-3 text-sm text-muted-foreground">
          A code generated on {formatWhen(meta.createdAt)} is still waiting to be entered (expires{' '}
          {formatWhen(meta.expiresAt)}, {meta.attemptsRemaining} tries left). Generating a new one
          stops the old one working.
        </p>
      ) : null}

      {error && <p className="mt-2 text-sm text-accent">{error}</p>}

      <button
        type="button"
        disabled={generate.isPending}
        onClick={() => {
          setError(null)
          generate.mutate(
            { transactionId: transaction.id, kind },
            {
              onSuccess: (data) => setCode(data.code),
              onError: (err) =>
                setError(err instanceof Error ? err.message : 'Could not generate a code'),
            }
          )
        }}
        className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {generate.isPending
          ? 'Generating…'
          : code || hasLiveCode
            ? 'Generate a new code'
            : `Generate ${kind === 'pickup' ? 'pickup' : 'return'} code`}
      </button>
    </div>
  )
}

/** Borrower side: types in the code the owner handed over. */
function BorrowerHandoffPanel({
  transaction,
  kind,
}: {
  transaction: PublicTransaction
  kind: HandoffKind
}) {
  const redeem = useRedeemHandoffCode()
  const codes = useHandoffCodes(transaction.id, true)
  const { refreshProfile } = useSession()
  const { addToast } = useToast()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const copy = HANDOFF_COPY[kind]
  const meta = codes.data?.codes.find((c) => c.kind === kind) ?? null

  return (
    <form
      className="rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!value.trim()) return
        setError(null)
        redeem.mutate(
          { transactionId: transaction.id, kind, code: value },
          {
            onSuccess: ({ settlement }) => {
              setValue('')
              // The deposit settlement moves the points balance in the sidebar.
              void refreshProfile()
              addToast({
                variant: 'success',
                title: kind === 'pickup' ? 'Pickup confirmed' : 'Return confirmed',
                description:
                  kind === 'pickup'
                    ? `${transaction.book.title} is yours to read. Check the due date on the card.`
                    : settlement
                      ? settlementSummary(settlement)
                      : 'The loan is closed.',
              })
            },
            onError: (err) =>
              setError(err instanceof Error ? err.message : 'Could not confirm that code'),
          }
        )
      }}
    >
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <KeyRound className="h-4 w-4 text-primary" aria-hidden />
        {copy.borrowerTitle}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{copy.borrowerHint}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={value}
          onChange={(event) => setValue(event.target.value.toUpperCase())}
          placeholder="ABCD-EFGH"
          maxLength={20}
          autoComplete="off"
          spellCheck={false}
          aria-label={copy.borrowerTitle}
          className="w-44 rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm uppercase tracking-[0.2em] text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
        />
        <button
          type="submit"
          disabled={redeem.isPending || !value.trim()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
        >
          {redeem.isPending ? 'Checking…' : 'Confirm'}
        </button>
      </div>

      {error && <p className="mt-2 text-sm text-accent">{error}</p>}

      {!error && meta?.locked && (
        <p className="mt-2 text-sm text-accent">
          This code is locked after too many wrong attempts — ask the owner for a new one.
        </p>
      )}
      {!error && meta?.expired && (
        <p className="mt-2 text-sm text-muted-foreground">
          The code you were given has expired — ask the owner for a new one.
        </p>
      )}
    </form>
  )
}

/**
 * The handoff step of a loan: `approved` + agreed meetup waits on a pickup
 * code, `borrowed` waits on a return code. The owner generates, the borrower
 * enters — in both directions, since the book is the owner's.
 */
export function HandoffCard({
  transaction,
  role,
}: {
  transaction: PublicTransaction
  role: TransactionRole
}) {
  const kind = pendingHandoffKind(transaction)
  if (!kind) return null

  return role === 'owner' ? (
    <OwnerHandoffPanel transaction={transaction} kind={kind} />
  ) : (
    <BorrowerHandoffPanel transaction={transaction} kind={kind} />
  )
}
