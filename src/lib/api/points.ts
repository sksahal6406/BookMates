// Server-only data layer for a user's points: the headline numbers and the
// ledger history behind them. Do not import this from client components.

import { prisma } from "@/lib/prisma/client"
import { HttpError } from "@/lib/api/http-error"
import type { PointsReason } from "@prisma/client"

/**
 * Statuses where the borrower's deposit is still tied up in a live loan. Not
 * `requested`: the deposit is only taken once the owner approves.
 */
const ACTIVE_LOAN_STATUSES = ["approved", "borrowed"] as const

/**
 * What counts as *earned*: points the platform paid for doing something.
 *
 * Deliberately excludes `deposit_refund` — that's the user's own deposit
 * coming back, so counting it would let anyone inflate the number just by
 * borrowing and returning the same book. `welcome` is out too: it's a grant
 * at signup, not something earned.
 */
const EARNED_REASONS = [
  "listing_bonus",
  "lending_bonus",
  "completion_bonus",
  "late_compensation",
  "cancellation_compensation",
  "referral",
] as const

export const POINTS_PAGE_SIZE = 25

export interface PointsSummary {
  /** Spendable right now — the `pointsBalance` column. */
  available: number
  /**
   * Deposits locked in live loans. The deposit is *deducted* when the owner approves,
   * so without this number a borrower with three books out just sees a balance
   * that looks mysteriously low.
   */
  onHold: number
  /** Rewards only — see EARNED_REASONS. Not deposits coming back. */
  lifetimeEarned: number
}

export interface PointsEntry {
  id: string
  amount: number
  reason: PointsReason
  createdAt: Date
  /** Null for account-level points (welcome, referral) and for deleted books. */
  book: { id: string; title: string } | null
}

export async function getPointsSummary(userId: string): Promise<PointsSummary> {
  const [profile, held, earned] = await Promise.all([
    prisma.userProfile.findUnique({ where: { id: userId }, select: { pointsBalance: true } }),
    prisma.transaction.aggregate({
      where: { borrowerId: userId, status: { in: [...ACTIVE_LOAN_STATUSES] } },
      _sum: { depositPoints: true },
    }),
    prisma.pointsLedger.aggregate({
      where: { userId, reason: { in: [...EARNED_REASONS] }, amount: { gt: 0 } },
      _sum: { amount: true },
    }),
  ])
  if (!profile) throw new HttpError("Profile not found", 404)

  if (process.env.NODE_ENV !== "production") {
    // The PRD treats the ledger as the source of truth while we store the
    // balance as a column. They only stay equal if every balance write also
    // writes a row, so shout early in dev if that invariant slips.
    const total = await prisma.pointsLedger.aggregate({ where: { userId }, _sum: { amount: true } })
    const ledgerSum = total._sum.amount ?? 0
    if (ledgerSum !== profile.pointsBalance) {
      console.warn(
        `[points] ledger drift for user ${userId}: balance=${profile.pointsBalance} ledger=${ledgerSum}`
      )
    }
  }

  return {
    available: profile.pointsBalance,
    onHold: held._sum.depositPoints ?? 0,
    lifetimeEarned: earned._sum.amount ?? 0,
  }
}

// The ledger is ordered by (createdAt, id), so the cursor carries both: paging
// on a timestamp alone would drop or repeat rows written in the same
// millisecond, which the return settlement does routinely.
function encodeCursor(entry: { createdAt: Date; id: string }): string {
  return `${entry.createdAt.toISOString()}_${entry.id}`
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  const separator = cursor.indexOf("_")
  const createdAt = separator > 0 ? new Date(cursor.slice(0, separator)) : new Date(NaN)
  const id = separator > 0 ? cursor.slice(separator + 1) : ""
  if (Number.isNaN(createdAt.getTime()) || !id) {
    throw new HttpError("Invalid cursor", 400)
  }
  return { createdAt, id }
}

export async function getPointsHistory(
  userId: string,
  options: { cursor?: string; limit?: number } = {}
): Promise<{ entries: PointsEntry[]; nextCursor: string | null }> {
  const limit = Math.min(Math.max(options.limit ?? POINTS_PAGE_SIZE, 1), 100)
  const after = options.cursor ? decodeCursor(options.cursor) : null

  const rows = await prisma.pointsLedger.findMany({
    where: {
      userId,
      ...(after
        ? {
            OR: [
              { createdAt: { lt: after.createdAt } },
              { createdAt: after.createdAt, id: { lt: after.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    // One extra row tells us whether another page exists without a count query.
    take: limit + 1,
    include: { transaction: { select: { book: { select: { id: true, title: true } } } } },
  })

  const page = rows.slice(0, limit)
  return {
    entries: page.map((row) => ({
      id: row.id,
      amount: row.amount,
      reason: row.reason,
      createdAt: row.createdAt,
      book: row.transaction?.book ?? null,
    })),
    nextCursor: rows.length > limit && page.length > 0 ? encodeCursor(page[page.length - 1]) : null,
  }
}
