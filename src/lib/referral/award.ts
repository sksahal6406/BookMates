// Server-only: pays out the referral bonus. Do not import from client
// components.

import type { Prisma } from "@prisma/client"
import { logEvent } from "@/lib/events/log"
import { REFERRAL_POINTS, REFERRAL_MAX_PAYOUTS_PER_REFERRER } from "@/lib/referral/rules"

type Tx = Prisma.TransactionClient

/**
 * Pays the referral bonus to both sides the first time a referred user lists
 * a book — not at signup. Signup alone is free to fake with throwaway
 * emails; a real book listing (title, photos, location) is the costly
 * action that makes the referral worth something. Call from inside the same
 * transaction that creates the book, after the insert.
 *
 * Idempotent via `referralRewardedAt`: no-ops if the user wasn't referred,
 * was already rewarded, this isn't their first-ever book, the referrer's
 * account no longer exists, or the referrer has hit their lifetime payout
 * cap (REFERRAL_MAX_PAYOUTS_PER_REFERRER).
 */
export async function maybeAwardReferralBonus(tx: Tx, userId: string, bookId: string): Promise<void> {
  const user = await tx.userProfile.findUnique({
    where: { id: userId },
    select: { referredById: true, referralRewardedAt: true },
  })
  if (!user?.referredById || user.referralRewardedAt) return

  const bookCount = await tx.book.count({ where: { ownerId: userId } })
  if (bookCount !== 1) return

  const referrer = await tx.userProfile.findUnique({
    where: { id: user.referredById },
    select: { id: true },
  })
  if (!referrer) return

  const priorPayouts = await tx.userProfile.count({
    where: { referredById: referrer.id, referralRewardedAt: { not: null } },
  })
  if (priorPayouts >= REFERRAL_MAX_PAYOUTS_PER_REFERRER) return

  await tx.userProfile.update({
    where: { id: userId },
    data: { referralRewardedAt: new Date(), pointsBalance: { increment: REFERRAL_POINTS } },
  })
  await tx.userProfile.update({
    where: { id: referrer.id },
    data: { pointsBalance: { increment: REFERRAL_POINTS } },
  })
  await tx.pointsLedger.createMany({
    data: [
      { userId, amount: REFERRAL_POINTS, reason: "referral" },
      { userId: referrer.id, amount: REFERRAL_POINTS, reason: "referral" },
    ],
  })

  await logEvent(tx, {
    actorId: userId,
    entityType: "user",
    entityId: referrer.id,
    action: "referral.rewarded",
    metadata: { referredUserId: userId, bookId, points: REFERRAL_POINTS },
  })
}
