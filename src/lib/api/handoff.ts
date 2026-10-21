// Server-only: the code-based handoff that moves a loan from `approved` to
// `borrowed` and from `borrowed` to `returned`.
//
// The owner always mints the code and the borrower always enters it, in both
// directions. The book belongs to the owner, so the owner is the one who hands
// over proof that it changed hands — in person, or written on a slip that
// travels with the parcel when a friend or courier carries the book. Whoever
// physically has the book and the code can register the handoff, which is the
// point: the code can only reach the borrower through the handoff itself.
//
// Do not import this from client components.

import { randomInt } from "crypto"
import { prisma } from "@/lib/prisma/client"
import { sha256Hex } from "@/lib/auth/crypto"
import { HttpError } from "@/lib/api/http-error"
import { logEvent } from "@/lib/events/log"
import {
  BONUS_PAIR_LIMIT,
  BONUS_PAIR_WINDOW_DAYS,
  HANDOFF_CODE_LENGTH,
  HANDOFF_CODE_MAX_ATTEMPTS,
  HANDOFF_CODE_TTL_SECONDS,
  LATE_PENALTY_MAX_RATE,
  LATE_PENALTY_RATE_PER_DAY,
  LENDING_BONUS_RATE,
  ON_TIME_BONUS_RATE,
} from "@/lib/transactions/constants"
import type { HandoffKind, PointsReason, Transaction } from "@prisma/client"

/** No 0/O/1/I/L — these get read aloud and copied by hand. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

const DAY_MS = 24 * 60 * 60 * 1000

function generateCode(): string {
  let code = ""
  for (let i = 0; i < HANDOFF_CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)]
  }
  return code
}

/** Display form only — the stored hash is always of the normalized code. */
export function formatHandoffCode(code: string): string {
  const half = Math.ceil(code.length / 2)
  return `${code.slice(0, half)}-${code.slice(half)}`
}

/** Accepts what a human typed: lowercase, spaces, the display dash. */
function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

export interface HandoffCodeMeta {
  kind: HandoffKind
  createdAt: Date
  expiresAt: Date
  expired: boolean
  attemptsRemaining: number
  locked: boolean
}

async function loadTransactionForHandoff(transactionId: string) {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { book: true },
  })
  if (!transaction) throw new HttpError("Transaction not found", 404)
  return transaction
}

function assertHandoffAllowed(transaction: Transaction, kind: HandoffKind): void {
  if (kind === "pickup") {
    if (transaction.status !== "approved") {
      throw new HttpError("A pickup code only applies to an approved request", 400)
    }
    if (transaction.meetupStatus !== "accepted") {
      throw new HttpError("Confirm the pickup details with the borrower first", 400)
    }
    return
  }

  if (transaction.status !== "borrowed") {
    throw new HttpError("A return code only applies to a book that's currently borrowed", 400)
  }
}

/**
 * Mints a fresh code for the owner to pass on. Any earlier unused code of the
 * same kind is dropped, so exactly one code is live at a time — the owner can
 * regenerate freely if they lose the one they were shown (it is displayed
 * once and only the hash is kept).
 */
export async function createHandoffCode(
  transactionId: string,
  callerId: string,
  kind: HandoffKind
): Promise<{ code: string; expiresAt: Date }> {
  const transaction = await loadTransactionForHandoff(transactionId)
  if (transaction.ownerId !== callerId) {
    throw new HttpError("Only the book's owner can generate a handoff code", 403)
  }
  assertHandoffAllowed(transaction, kind)

  const code = generateCode()
  const expiresAt = new Date(Date.now() + HANDOFF_CODE_TTL_SECONDS * 1000)

  await prisma.$transaction([
    prisma.handoffCode.deleteMany({ where: { transactionId, kind, usedAt: null } }),
    prisma.handoffCode.create({
      data: { transactionId, kind, codeHash: sha256Hex(code), expiresAt },
    }),
  ])

  // Never log the raw/hashed code itself — only that one was minted.
  await logEvent(prisma, {
    actorId: callerId,
    entityType: "transaction",
    entityId: transactionId,
    action: "handoff.code_created",
    metadata: { kind },
  })

  return { code: formatHandoffCode(code), expiresAt }
}

/**
 * Non-secret state of the live codes, for both parties: lets the owner see
 * that a code is already out there and the borrower see that the one they
 * were given has expired or locked.
 */
export async function getHandoffCodeMeta(
  transactionId: string,
  callerId: string
): Promise<HandoffCodeMeta[]> {
  const transaction = await loadTransactionForHandoff(transactionId)
  if (transaction.ownerId !== callerId && transaction.borrowerId !== callerId) {
    throw new HttpError("Forbidden", 403)
  }

  const codes = await prisma.handoffCode.findMany({
    where: { transactionId, usedAt: null },
    orderBy: { createdAt: "desc" },
  })

  const seen = new Set<HandoffKind>()
  const meta: HandoffCodeMeta[] = []
  for (const code of codes) {
    if (seen.has(code.kind)) continue
    seen.add(code.kind)
    meta.push({
      kind: code.kind,
      createdAt: code.createdAt,
      expiresAt: code.expiresAt,
      expired: code.expiresAt < new Date(),
      attemptsRemaining: Math.max(0, HANDOFF_CODE_MAX_ATTEMPTS - code.attempts),
      locked: code.attempts >= HANDOFF_CODE_MAX_ATTEMPTS,
    })
  }
  return meta
}

export interface ReturnSettlement {
  onTime: boolean
  lateDays: number
  /** Deposit returned to the borrower — always the full amount. */
  refund: number
  /** Charged to the borrower and paid over to the owner. */
  penalty: number
  /** `completion_bonus`, minted for the borrower when they're on time. */
  borrowerBonus: number
  /** `lending_bonus`, minted for the owner on any completed return. */
  ownerBonus: number
  /** True when the pair cap suppressed both bonuses. */
  bonusesCapped: boolean
}

/**
 * How a completed loan settles.
 *
 * The borrower's deposit always comes back in full. A late return is charged
 * per whole day (capped well below the deposit) and that charge is *transferred
 * to the owner*, not burned — it compensates the person left waiting and mints
 * nothing. On top of that, two minted bonuses: the borrower's for being on
 * time, the owner's for having lent the book at all.
 *
 * Lateness is measured when the return code is entered, and splits into two
 * deliberately different ideas:
 *   - `onTime` is strict — a minute over and the borrower's bonus is gone;
 *   - `lateDays` counts only *whole* days overdue, so the first day's slip
 *     costs nothing extra and the charge grows a day at a time rather than
 *     jumping the moment the due time passes.
 *
 * `bonusesAllowed` is the collusion brake (see BONUS_PAIR_LIMIT): when it's
 * false the deposit and any late transfer still settle, but nothing is minted.
 *
 * A missing due date counts as on time — the field is set at pickup, so that
 * would only happen to a row predating this flow.
 */
export function computeReturnSettlement(
  depositPoints: number,
  dueDate: Date | null,
  returnedAt: Date,
  bonusesAllowed = true
): ReturnSettlement {
  const overdueMs = dueDate ? returnedAt.getTime() - dueDate.getTime() : 0
  const onTime = overdueMs <= 0
  const lateDays = onTime ? 0 : Math.floor(overdueMs / DAY_MS)

  const penaltyCap = Math.floor(depositPoints * LATE_PENALTY_MAX_RATE)
  const penalty = Math.min(Math.round(depositPoints * LATE_PENALTY_RATE_PER_DAY) * lateDays, penaltyCap)

  const borrowerBonus =
    bonusesAllowed && onTime ? Math.round(depositPoints * ON_TIME_BONUS_RATE) : 0
  const ownerBonus = bonusesAllowed ? Math.round(depositPoints * LENDING_BONUS_RATE) : 0

  return {
    onTime,
    lateDays,
    refund: depositPoints,
    penalty,
    borrowerBonus,
    ownerBonus,
    bonusesCapped: !bonusesAllowed,
  }
}

export interface RedeemResult {
  transaction: Transaction
  settlement: ReturnSettlement | null
}

/**
 * Verifies a code the borrower typed and advances the loan.
 *
 * The code is looked up *within this transaction only* (and this kind), so a
 * code from another loan can never apply here. Wrong guesses are counted on
 * the row itself — recorded outside the state-changing transaction so the
 * increment survives the thrown error — and the code locks after
 * HANDOFF_CODE_MAX_ATTEMPTS, leaving the owner as the only source of a new one.
 */
export async function redeemHandoffCode(
  transactionId: string,
  callerId: string,
  kind: HandoffKind,
  rawCode: string
): Promise<RedeemResult> {
  const transaction = await loadTransactionForHandoff(transactionId)
  if (transaction.borrowerId !== callerId) {
    throw new HttpError("Only the borrower can enter a handoff code", 403)
  }
  assertHandoffAllowed(transaction, kind)

  const record = await prisma.handoffCode.findFirst({
    where: { transactionId, kind, usedAt: null },
    orderBy: { createdAt: "desc" },
  })
  if (!record) {
    throw new HttpError("No code has been generated yet — ask the owner for one", 400)
  }
  if (record.expiresAt < new Date()) {
    throw new HttpError("That code has expired — ask the owner for a new one", 400)
  }

  // Take an attempt before comparing: "add one if still under the limit" is one
  // atomic statement, so a burst of parallel guesses can't all slip past a
  // counter that was read first and bumped afterwards.
  const attempt = await prisma.handoffCode.updateMany({
    where: { id: record.id, usedAt: null, attempts: { lt: HANDOFF_CODE_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  })
  if (attempt.count === 0) {
    throw new HttpError("Too many wrong attempts — ask the owner for a new code", 400)
  }

  if (record.codeHash !== sha256Hex(normalizeCode(rawCode))) {
    // Close enough under concurrency; the lock itself above is exact.
    const remaining = Math.max(0, HANDOFF_CODE_MAX_ATTEMPTS - (record.attempts + 1))
    await logEvent(prisma, {
      actorId: callerId,
      entityType: "transaction",
      entityId: transactionId,
      action: "handoff.code_redeem_failed",
      metadata: { kind, attemptsRemaining: remaining },
    })
    throw new HttpError(
      remaining > 0
        ? `That code isn't right — ${remaining} ${remaining === 1 ? "try" : "tries"} left`
        : "Too many wrong attempts — ask the owner for a new code",
      400
    )
  }

  const now = new Date()

  return prisma.$transaction(async (tx) => {
    // Claiming the code and moving the status are both conditional writes, so
    // two simultaneous entries can't both take effect.
    const claimed = await tx.handoffCode.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    })
    if (claimed.count === 0) {
      throw new HttpError("That code has already been used", 400)
    }

    if (kind === "pickup") {
      const moved = await tx.transaction.updateMany({
        where: { id: transactionId, status: "approved" },
        data: {
          status: "borrowed",
          borrowedAt: now,
          // The clock starts at the real handoff, not at request time.
          dueDate: new Date(now.getTime() + transaction.book.maxBorrowDays * DAY_MS),
        },
      })
      if (moved.count === 0) {
        throw new HttpError("This request is no longer awaiting pickup", 400)
      }
      await tx.book.update({ where: { id: transaction.bookId }, data: { status: "borrowed" } })

      await logEvent(tx, {
        actorId: callerId,
        entityType: "transaction",
        entityId: transactionId,
        action: "transaction.picked_up",
      })

      const updated = await tx.transaction.findUniqueOrThrow({ where: { id: transactionId } })
      return { transaction: updated, settlement: null }
    }

    const moved = await tx.transaction.updateMany({
      where: { id: transactionId, status: "borrowed" },
      data: { status: "returned", returnedAt: now },
    })
    if (moved.count === 0) {
      throw new HttpError("This book has already been returned", 400)
    }
    await tx.book.update({ where: { id: transaction.bookId }, data: { status: "available" } })

    // Collusion brake: count how many loans this same pair has already closed
    // inside the window. Counted here, inside the transaction, so it can't be
    // raced by two returns settling at once.
    const recentPairLoans = await tx.transaction.count({
      where: {
        id: { not: transactionId },
        ownerId: transaction.ownerId,
        borrowerId: transaction.borrowerId,
        status: "returned",
        returnedAt: { gte: new Date(now.getTime() - BONUS_PAIR_WINDOW_DAYS * DAY_MS) },
      },
    })

    const settlement = computeReturnSettlement(
      transaction.depositPoints,
      transaction.dueDate,
      now,
      recentPairLoans < BONUS_PAIR_LIMIT
    )

    // One ledger row per user per reason, so every point movement is
    // attributable: the deposit comes back in full, the late charge is a
    // separate transfer, and each side's bonus stands on its own.
    const ledgerRows: { userId: string; amount: number; reason: PointsReason }[] = [
      { userId: transaction.borrowerId, amount: settlement.refund, reason: "deposit_refund" },
    ]
    if (settlement.penalty > 0) {
      ledgerRows.push({
        userId: transaction.borrowerId,
        amount: -settlement.penalty,
        reason: "late_penalty",
      })
      ledgerRows.push({
        userId: transaction.ownerId,
        amount: settlement.penalty,
        reason: "late_compensation",
      })
    }
    if (settlement.borrowerBonus > 0) {
      ledgerRows.push({
        userId: transaction.borrowerId,
        amount: settlement.borrowerBonus,
        reason: "completion_bonus",
      })
    }
    if (settlement.ownerBonus > 0) {
      ledgerRows.push({
        userId: transaction.ownerId,
        amount: settlement.ownerBonus,
        reason: "lending_bonus",
      })
    }

    await tx.pointsLedger.createMany({
      data: ledgerRows.map((row) => ({ ...row, transactionId })),
    })

    await tx.userProfile.update({
      where: { id: transaction.borrowerId },
      data: {
        pointsBalance: {
          increment: settlement.refund - settlement.penalty + settlement.borrowerBonus,
        },
        totalBorrowed: { increment: 1 },
      },
    })
    await tx.userProfile.update({
      where: { id: transaction.ownerId },
      data: {
        pointsBalance: { increment: settlement.ownerBonus + settlement.penalty },
        totalLent: { increment: 1 },
      },
    })

    await logEvent(tx, {
      actorId: callerId,
      entityType: "transaction",
      entityId: transactionId,
      action: "transaction.returned",
      metadata: {
        onTime: settlement.onTime,
        lateDays: settlement.lateDays,
        penalty: settlement.penalty,
        borrowerBonus: settlement.borrowerBonus,
        ownerBonus: settlement.ownerBonus,
        bonusesCapped: settlement.bonusesCapped,
      },
    })

    const updated = await tx.transaction.findUniqueOrThrow({ where: { id: transactionId } })
    return { transaction: updated, settlement }
  })
}
