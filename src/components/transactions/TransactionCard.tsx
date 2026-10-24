'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import type { PublicTransaction } from '@/lib/transactions/types'
import type { TransactionRole } from '@/lib/transactions/use-transactions'

const STATUS_LABELS: Record<PublicTransaction['status'], string> = {
  requested: 'Requested',
  approved: 'Approved — arrange pickup',
  borrowed: 'Borrowed',
  returned: 'Returned',
  cancelled: 'Cancelled',
  disputed: 'Disputed',
}

const STATUS_CLASSES: Record<PublicTransaction['status'], string> = {
  requested: 'bg-muted text-muted-foreground',
  approved: 'bg-primary/10 text-primary',
  borrowed: 'bg-secondary/10 text-secondary',
  returned: 'bg-secondary/10 text-secondary',
  cancelled: 'bg-muted text-muted-foreground',
  disputed: 'bg-accent/10 text-accent',
}

export function TransactionCard({
  transaction,
  role,
  children,
}: {
  transaction: PublicTransaction
  role: TransactionRole
  children?: ReactNode
}) {
  const counterpart = role === 'borrower' ? transaction.owner : transaction.borrower
  const cover = transaction.book.photos[0]

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <Link href={`/discover/${transaction.book.id}`} className="flex items-start gap-4">
        <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
          {cover ? (
            <Image src={cover} alt={transaction.book.title} fill sizes="56px" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <BookOpen className="h-5 w-5" aria-hidden />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-foreground hover:underline">
              {transaction.book.title}
            </h3>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS_CLASSES[transaction.status]}`}
            >
              {STATUS_LABELS[transaction.status]}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {role === 'borrower' ? 'From' : 'To'} {counterpart.name || 'A BookMates member'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {transaction.depositPoints.toLocaleString('en-IN')} pts deposit
            {transaction.dueDate &&
              ` · due ${new Date(transaction.dueDate).toLocaleDateString('en-IN')}`}
          </p>
        </div>
      </Link>
      {children && <div className="mt-4 space-y-3">{children}</div>}
    </div>
  )
}
