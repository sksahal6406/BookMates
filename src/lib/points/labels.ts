// Client-safe copy for the points ledger. Every PointsReason needs an entry
// here — the enum name must never reach the UI ("late_compensation" means
// nothing to a reader).

import type { PointsReason } from "@prisma/client"

interface ReasonCopy {
  label: string
  /** One line on why the points moved, shown under the label. */
  detail: string
}

export const REASON_COPY: Record<PointsReason, ReasonCopy> = {
  welcome: {
    label: "Welcome points",
    detail: "Your starting balance as a new member",
  },
  listing_bonus: {
    label: "Listing bonus",
    detail: "For adding a book to your shelf",
  },
  lending_bonus: {
    label: "Lending bonus",
    detail: "For lending your book and getting it back",
  },
  completion_bonus: {
    label: "On-time bonus",
    detail: "For returning a book by its due date",
  },
  deposit_hold: {
    label: "Deposit held",
    detail: "Set aside while you borrow — returned when the book goes back",
  },
  deposit_refund: {
    label: "Deposit released",
    detail: "Your deposit, back in your balance",
  },
  late_penalty: {
    label: "Late fee",
    detail: "Charged for each full day past the due date",
  },
  late_compensation: {
    label: "Late fee received",
    detail: "Paid to you for the wait on an overdue return",
  },
  damage_penalty: {
    label: "Damage charge",
    detail: "Deducted after a reported damage to a borrowed book",
  },
  referral: {
    label: "Referral bonus",
    detail: "For bringing someone new to ShelfShare",
  },
  cancellation_fee: {
    label: "Cancellation fee",
    detail: "Kept when you cancel after the pickup was agreed",
  },
  cancellation_compensation: {
    label: "Cancellation fee received",
    detail: "Paid to you when a borrower cancels after the pickup was agreed",
  },
  owner_cancellation_penalty: {
    label: "Cancellation penalty",
    detail: "Charged when you cancel a loan you had already approved",
  },
}

/** Month heading for a run of entries, e.g. "October 2026". */
export function monthLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
}

export function formatPoints(amount: number): string {
  return `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${Math.abs(amount).toLocaleString("en-IN")}`
}
