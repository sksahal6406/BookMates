// Server-only: book reviews. A borrower reviews the book once per loan, after
// the return is confirmed. The owner can reply once. Any other signed-in reader
// can report a review; past REVIEW_HIDE_REPORT_THRESHOLD distinct reports it
// drops out of public view and out of the book's average.
//
// Do not import this from client components.

import { prisma } from "@/lib/prisma/client"
import { HttpError } from "@/lib/api/http-error"
import { logEvent } from "@/lib/events/log"
import type { Prisma, Review } from "@prisma/client"

export const REVIEW_HIDE_REPORT_THRESHOLD = 3
const PUBLIC_REVIEW_LIMIT = 20

/** Reviews that count toward a book's rating and show publicly. */
const VISIBLE: Prisma.ReviewWhereInput = { reportCount: { lt: REVIEW_HIDE_REPORT_THRESHOLD } }

export interface ReviewInput {
  rating: number
  comment?: string | null
}

/** What any reader sees — the reviewer's name, never their id or email. */
export interface PublicReview {
  id: string
  rating: number
  comment: string | null
  createdAt: Date
  reviewerName: string
  ownerReply: string | null
  ownerReplyAt: Date | null
}

/** "Sanket Patel" → "Sanket P.", so readers get a first name without a full identity. */
function displayName(name: string | null): string {
  if (!name) return "A reader"
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0]
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

/**
 * Recalculates a book's rating from its visible reviews. Called inside the
 * same database transaction as every write that changes what's visible, so the
 * stored average can't drift from the reviews behind it.
 */
async function refreshBookRating(tx: Prisma.TransactionClient, bookId: string): Promise<void> {
  const agg = await tx.review.aggregate({
    where: { bookId, ...VISIBLE },
    _avg: { rating: true },
    _count: { _all: true },
  })
  await tx.book.update({
    where: { id: bookId },
    data: {
      ratingAvg: agg._count._all > 0 ? agg._avg.rating : null,
      ratingCount: agg._count._all,
    },
  })
}

export async function createReview(
  transactionId: string,
  callerId: string,
  input: ReviewInput
): Promise<Review> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { review: true },
  })
  if (!transaction) throw new HttpError("Transaction not found", 404)
  if (transaction.borrowerId !== callerId) {
    throw new HttpError("Only the borrower can review this book", 403)
  }
  if (transaction.status !== "returned") {
    throw new HttpError("You can review a book once it's been returned", 400)
  }
  if (transaction.review) {
    throw new HttpError("You've already reviewed this loan", 400)
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        transactionId,
        bookId: transaction.bookId,
        reviewerId: callerId,
        rating: input.rating,
        comment: input.comment ?? null,
      },
    })
    await refreshBookRating(tx, transaction.bookId)
    await logEvent(tx, {
      actorId: callerId,
      entityType: "review",
      entityId: review.id,
      action: "review.created",
      metadata: { bookId: transaction.bookId, transactionId, rating: input.rating },
    })
    return review
  })
}

export async function replyToReview(reviewId: string, callerId: string, reply: string): Promise<Review> {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { book: { select: { ownerId: true } } },
  })
  if (!review) throw new HttpError("Review not found", 404)
  if (review.book.ownerId !== callerId) {
    throw new HttpError("Only the book's owner can reply", 403)
  }
  if (review.ownerReply) {
    throw new HttpError("You've already replied to this review", 400)
  }

  // Conditional on the reply still being empty, so two simultaneous replies
  // can't both land.
  const claimed = await prisma.review.updateMany({
    where: { id: reviewId, ownerReply: null },
    data: { ownerReply: reply, ownerReplyAt: new Date() },
  })
  if (claimed.count === 0) throw new HttpError("You've already replied to this review", 400)

  await logEvent(prisma, {
    actorId: callerId,
    entityType: "review",
    entityId: reviewId,
    action: "review.replied",
  })

  return prisma.review.findUniqueOrThrow({ where: { id: reviewId } })
}

export async function reportReview(reviewId: string, callerId: string): Promise<{ hidden: boolean }> {
  const review = await prisma.review.findUnique({ where: { id: reviewId } })
  if (!review) throw new HttpError("Review not found", 404)
  if (review.reviewerId === callerId) {
    throw new HttpError("You can't report your own review", 400)
  }

  const alreadyReported = await prisma.reviewReport.findUnique({
    where: { reviewId_reporterId: { reviewId, reporterId: callerId } },
  })
  if (alreadyReported) {
    return { hidden: review.reportCount >= REVIEW_HIDE_REPORT_THRESHOLD }
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.reviewReport.create({ data: { reviewId, reporterId: callerId } })
      const bumped = await tx.review.update({
        where: { id: reviewId },
        data: { reportCount: { increment: 1 } },
      })
      await refreshBookRating(tx, review.bookId)
      const hidden = bumped.reportCount >= REVIEW_HIDE_REPORT_THRESHOLD
      await logEvent(tx, {
        actorId: callerId,
        entityType: "review",
        entityId: reviewId,
        action: hidden ? "review.hidden" : "review.reported",
        metadata: { reportCount: bumped.reportCount },
      })
      return bumped
    })
    return { hidden: updated.reportCount >= REVIEW_HIDE_REPORT_THRESHOLD }
  } catch (err) {
    // Two identical reports racing past the check above: the unique index lets
    // one through. The loser rolls back cleanly and reads the winner's state.
    if ((err as { code?: string }).code === "P2002") {
      const current = await prisma.review.findUniqueOrThrow({ where: { id: reviewId } })
      return { hidden: current.reportCount >= REVIEW_HIDE_REPORT_THRESHOLD }
    }
    throw err
  }
}

export async function listBookReviews(bookId: string): Promise<PublicReview[]> {
  const rows = await prisma.review.findMany({
    where: { bookId, ...VISIBLE },
    orderBy: { createdAt: "desc" },
    take: PUBLIC_REVIEW_LIMIT,
    include: { reviewer: { select: { name: true } } },
  })
  return rows.map((row) => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.createdAt,
    reviewerName: displayName(row.reviewer.name),
    ownerReply: row.ownerReply,
    ownerReplyAt: row.ownerReplyAt,
  }))
}
