// Client-safe handoff helpers (type-only Prisma imports — no DB access here).
// The server-side logic lives in src/lib/api/handoff.ts.

import type { HandoffKind, MeetupStatus, TransactionStatus } from "@prisma/client"

/**
 * Which code this loan is waiting on, or null when it isn't at a handoff
 * point. Pickup requires an agreed meetup (`accepted`) — that's the existing
 * "pickup confirmed" step in the borrow flow, whether the two of them meet in
 * person or the book travels there with a friend or courier.
 */
export function pendingHandoffKind(transaction: {
  status: TransactionStatus
  meetupStatus: MeetupStatus | null
}): HandoffKind | null {
  if (transaction.status === "approved" && transaction.meetupStatus === "accepted") return "pickup"
  if (transaction.status === "borrowed") return "return"
  return null
}

export const HANDOFF_COPY: Record<
  HandoffKind,
  { ownerTitle: string; ownerHint: string; borrowerTitle: string; borrowerHint: string }
> = {
  pickup: {
    ownerTitle: "Pickup code",
    ownerHint:
      "Generate this when the book is on its way — read it out at the meetup, or send it along with whoever carries the book. The borrower enters it to start the loan.",
    borrowerTitle: "Enter the pickup code",
    borrowerHint:
      "The owner will give you this code with the book. Entering it starts your borrowing period.",
  },
  return: {
    ownerTitle: "Return code",
    ownerHint:
      "Generate this when the book is coming back and pass it to the borrower. They enter it to close the loan.",
    borrowerTitle: "Enter the return code",
    borrowerHint:
      "Ask the owner for this code when you return the book. Entering it closes the loan and releases your deposit.",
  },
}
