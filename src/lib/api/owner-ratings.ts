// Server-only: a borrower's rating of the book's owner — pickup, communication,
// condition of the handoff, etc. Distinct from Review, which rates the book.
// One rating per loan, written to the Transaction row itself and rolled up
// into UserProfile.ratingAvg/ratingCount (see refreshOwnerRating below).
//
// Do not import this from client components.

import { prisma } from "@/lib/prisma/client"
import { HttpError } from "@/lib/api/http-error"
import type { Prisma, Transaction } from "@prisma/client"

export interface OwnerRatingInput {
  rating: number
  comment?: string | null
}

/**
 * Recalculates an owner's rating from every loan where a borrower rated them.
 * Called inside the same transaction as the write that sets it, so the
 * stored average can't drift from the ratings behind it.
 */
async function refreshOwnerRating(tx: Prisma.TransactionClient, ownerId: string): Promise<void> {
  const agg = await tx.transaction.aggregate({
    where: { ownerId, ownerRating: { not: null } },
    _avg: { ownerRating: true },
    _count: { _all: true },
  })
  await tx.userProfile.update({
    where: { id: ownerId },
    data: {
      ratingAvg: agg._count._all > 0 ? agg._avg.ownerRating : null,
      ratingCount: agg._count._all,
    },
  })
}

export async function rateOwner(
  transactionId: string,
  callerId: string,
  input: OwnerRatingInput
): Promise<Transaction> {
  const transaction = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!transaction) throw new HttpError("Transaction not found", 404)
  if (transaction.borrowerId !== callerId) {
    throw new HttpError("Only the borrower can rate the owner", 403)
  }
  if (transaction.status !== "returned") {
    throw new HttpError("You can rate the owner once the loan has been returned", 400)
  }
  if (transaction.ownerRating !== null) {
    throw new HttpError("You've already rated this owner for this loan", 400)
  }

  return prisma.$transaction(async (tx) => {
    // Conditional on ownerRating still being empty, so two simultaneous
    // submissions can't both land.
    const claimed = await tx.transaction.updateMany({
      where: { id: transactionId, ownerRating: null },
      data: { ownerRating: input.rating, ownerReview: input.comment ?? null },
    })
    if (claimed.count === 0) {
      throw new HttpError("You've already rated this owner for this loan", 400)
    }

    await refreshOwnerRating(tx, transaction.ownerId)
    return tx.transaction.findUniqueOrThrow({ where: { id: transactionId } })
  })
}
