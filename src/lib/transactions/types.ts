// Client-safe shape of a transaction as the API actually returns it —
// both parties reduced to the counterparty allowlist (no email, no location)
// and the book's true coordinates stripped server-side by toPublicTransaction
// (src/lib/auth/serialize.ts).

import type { Book, HandoffKind, Review, Transaction } from '@prisma/client'
import type { CounterpartyProfile } from '@/lib/auth/serialize'

type PublicUser = CounterpartyProfile
type PublicBook = Omit<Book, 'latitude' | 'longitude'>

export type PublicTransaction = Transaction & {
  book: PublicBook
  borrower: PublicUser
  owner: PublicUser
  review: Review | null
}

/** Non-secret state of a live handoff code — never the code itself. */
export interface HandoffCodeMeta {
  kind: HandoffKind
  createdAt: string
  expiresAt: string
  expired: boolean
  attemptsRemaining: number
  locked: boolean
}

/** What a successful `return` redeem paid out, to both sides. */
export interface ReturnSettlement {
  onTime: boolean
  lateDays: number
  refund: number
  /** Charged to the borrower, transferred to the owner. */
  penalty: number
  borrowerBonus: number
  ownerBonus: number
  /** True when the same-pair cap suppressed both bonuses. */
  bonusesCapped: boolean
}
