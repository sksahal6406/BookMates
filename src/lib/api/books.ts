// Server-only data layer — talks to Postgres directly via Prisma.
// Do not import this from client components; call it from route handlers
// or server components instead.

import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { boundingBox, distanceKm, type LatLng } from "@/lib/geo/distance"
import { FUZZ_MAX_SHIFT_METERS, fuzzLocation } from "@/lib/geo/fuzz"
import { DEFAULT_RADIUS, METERS_PER_DEG_LAT, degreesPerMeterLongitude } from "@/lib/geo/constants"
import type { MapBounds, NearbyBook } from "@/lib/discover/types"
import { HttpError } from "@/lib/api/http-error"
import { MIN_POINTS_TO_BORROW } from "@/lib/points/rules"
import { assertEmailVerified } from "@/lib/auth/verification-gate"
import { MAX_BOOK_PHOTOS, validateImageUpload } from "@/lib/uploads/image"
import { storeImage } from "@/lib/uploads/storage"
import {
  BORROWER_CANCEL_FEE_RATE,
  OWNER_CANCEL_PENALTY_POINTS,
  REQUEST_EXPIRY_DAYS,
} from "@/lib/transactions/constants"
import { logEvent } from "@/lib/events/log"
import type { Book, Transaction, BookCondition, PointsReason, Prisma, Review, UserProfile } from "@prisma/client"

export type TransactionWithParties = Transaction & {
  book: Book
  borrower: UserProfile
  owner: UserProfile
  review: Review | null
}

export interface NearbyBooksParams {
  /** Viewer's own id — their books are excluded from their Discover results. */
  viewerId: string
  latitude: number
  longitude: number
  radiusMeters?: number
  /**
   * Map viewport, for when the user pans past their search circle. When set,
   * the query is "only what's on screen": `radiusMeters` is not applied, and
   * the schema caps how large a viewport can be so it can't sweep the table.
   */
  bounds?: MapBounds
  genre?: string
  language?: string
  condition?: BookCondition
  maxDeposit?: number
  minDeposit?: number
  q?: string
  limit?: number
  offset?: number
}

/**
 * Ceiling on rows pulled out of the bounding box before the exact-distance
 * pass runs in JS. The box is small (10km max), so this only bites in dense
 * areas — and when it does, nearest-first ordering is what suffers. Switching
 * to PostGIS `ST_DWithin` (PRD §7.3) is the fix once that becomes real.
 */
const MAX_CANDIDATE_ROWS = 500

type BookWithOwner = Book & { owner: UserProfile }

/**
 * Maps a DB row to the public DTO. Two privacy rules live here:
 *   1. the pin is snapped to a grid cell, never the true location;
 *   2. the distance is measured from that *snapped* pin, so the exact
 *      coordinates can't be trilaterated out of repeated queries.
 */
function toNearbyBook(book: BookWithOwner, viewer: LatLng): NearbyBook {
  const pin = fuzzLocation({ latitude: book.latitude, longitude: book.longitude })

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    genre: book.genre,
    language: book.language,
    condition: book.condition,
    description: book.description,
    photos: book.photos,
    depositPoints: book.depositPoints,
    maxBorrowDays: book.maxBorrowDays,
    areaLabel: book.areaLabel,
    latitude: pin.latitude,
    longitude: pin.longitude,
    distanceKm: distanceKm(viewer, pin),
    ratingAvg: book.ratingAvg,
    ratingCount: book.ratingCount,
    owner: {
      id: book.owner.id,
      name: book.owner.name,
      avatarUrl: book.owner.avatarUrl,
      ratingAvg: book.owner.ratingAvg,
      ratingCount: book.owner.ratingCount,
      isVerified: book.owner.isVerified,
    },
  }
}

export async function getNearbyBooks(
  params: NearbyBooksParams
): Promise<{ books: NearbyBook[]; hasMore: boolean }> {
  const {
    viewerId,
    latitude,
    longitude,
    radiusMeters = DEFAULT_RADIUS,
    bounds,
    genre,
    language,
    condition,
    maxDeposit,
    minDeposit,
    q,
    limit = 24,
    offset = 0,
  } = params

  const viewer: LatLng = { latitude, longitude }

  // Pad the box by the most a pin can shift when snapped, so a book that
  // snaps *into* range isn't filtered out before the distance pass.
  const box = bounds
    ? {
        minLatitude: bounds.south - FUZZ_MAX_SHIFT_METERS / METERS_PER_DEG_LAT,
        maxLatitude: bounds.north + FUZZ_MAX_SHIFT_METERS / METERS_PER_DEG_LAT,
        minLongitude: bounds.west - FUZZ_MAX_SHIFT_METERS * degreesPerMeterLongitude(viewer.latitude),
        maxLongitude: bounds.east + FUZZ_MAX_SHIFT_METERS * degreesPerMeterLongitude(viewer.latitude),
      }
    : boundingBox(viewer, radiusMeters + FUZZ_MAX_SHIFT_METERS)

  const candidates = await prisma.book.findMany({
    where: {
      status: "available",
      ownerId: { not: viewerId },
      latitude: { gte: box.minLatitude, lte: box.maxLatitude },
      longitude: { gte: box.minLongitude, lte: box.maxLongitude },
      ...(minDeposit !== undefined || maxDeposit !== undefined
        ? {
            depositPoints: {
              ...(minDeposit !== undefined ? { gte: minDeposit } : {}),
              ...(maxDeposit !== undefined ? { lte: maxDeposit } : {}),
            },
          }
        : {}),
      ...(genre ? { genre: { has: genre } } : {}),
      ...(language ? { language } : {}),
      ...(condition ? { condition } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { author: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: { owner: true },
    take: MAX_CANDIDATE_ROWS,
  })

  const inRange = candidates
    .map((book) => toNearbyBook(book, viewer))
    .filter((book) =>
      bounds
        ? book.latitude >= bounds.south &&
          book.latitude <= bounds.north &&
          book.longitude >= bounds.west &&
          book.longitude <= bounds.east
        : book.distanceKm * 1000 <= radiusMeters
    )
    .sort((a, b) => a.distanceKm - b.distanceKm)

  return {
    books: inRange.slice(offset, offset + limit),
    hasMore: inRange.length > offset + limit,
  }
}

/** Book detail for a prospective borrower — same privacy rules as the list. */
export async function getNearbyBookById(
  id: string,
  viewer: LatLng
): Promise<NearbyBook | null> {
  const book = await prisma.book.findUnique({ where: { id }, include: { owner: true } })
  if (!book) return null
  return toNearbyBook(book, viewer)
}

/** Raw row including true coordinates — owner-side use only, never a response. */
export async function getBookById(id: string): Promise<Book | null> {
  return prisma.book.findUnique({ where: { id } })
}

async function requireSessionUserId(): Promise<string> {
  const session = await getSessionUser()
  if (!session) throw new Error("Not authenticated")
  return session.id
}

export async function getUserProfile(userId: string) {
  return prisma.userProfile.findUnique({ where: { id: userId } })
}

export async function getCurrentUserProfile() {
  const session = await getSessionUser()
  if (!session) return null
  return getUserProfile(session.id)
}

export async function createBook(
  book: Omit<Prisma.BookUncheckedCreateInput, "ownerId">
): Promise<Book> {
  const userId = await requireSessionUserId()
  await assertEmailVerified(userId)
  const created = await prisma.book.create({ data: { ...book, ownerId: userId } })
  await logEvent(prisma, {
    actorId: userId,
    entityType: "book",
    entityId: created.id,
    action: "book.created",
    metadata: { title: created.title, depositPoints: created.depositPoints },
  })
  return created
}

export async function updateBook(
  id: string,
  updates: Prisma.BookUncheckedUpdateInput
): Promise<Book> {
  const userId = await requireSessionUserId()
  const updated = await prisma.book.update({ where: { id }, data: updates })
  await logEvent(prisma, {
    actorId: userId,
    entityType: "book",
    entityId: id,
    action: "book.updated",
    metadata: JSON.parse(JSON.stringify(updates)),
  })
  return updated
}

export async function deleteBook(id: string): Promise<void> {
  const userId = await requireSessionUserId()
  await prisma.book.delete({ where: { id } })
  await logEvent(prisma, { actorId: userId, entityType: "book", entityId: id, action: "book.deleted" })
}

export async function getUserBooks(userId: string): Promise<Book[]> {
  return prisma.book.findMany({ where: { ownerId: userId }, orderBy: { createdAt: "desc" } })
}

export async function requestBorrow(bookId: string): Promise<Transaction> {
  const userId = await requireSessionUserId()
  await assertEmailVerified(userId)

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) throw new HttpError("Book not found", 404)
  if (book.ownerId === userId) throw new HttpError("You can't borrow your own book", 400)
  if (book.status !== "available") throw new HttpError("This book isn't available to borrow", 400)

  const existingRequest = await prisma.transaction.findFirst({
    where: { bookId, borrowerId: userId, status: { in: ["requested", "approved", "borrowed"] } },
  })
  if (existingRequest) {
    throw new HttpError("You already have a request for this book", 400)
  }

  const profile = await prisma.userProfile.findUnique({ where: { id: userId } })
  if (!profile) throw new HttpError("Profile not found", 404)
  // Both checks live on the server: the discover page's copy of these rules is
  // only a hint, and the API must hold even when called directly.
  if (profile.pointsBalance < MIN_POINTS_TO_BORROW) {
    throw new HttpError(`You need at least ${MIN_POINTS_TO_BORROW} points to borrow`, 400)
  }
  if (profile.pointsBalance < book.depositPoints) {
    throw new HttpError("Insufficient points for deposit", 400)
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // No points move here: the deposit is only taken when the owner approves
      // (see approveBorrow), so a pending request costs the borrower nothing.
      const transaction = await tx.transaction.create({
        data: {
          bookId,
          borrowerId: userId,
          ownerId: book.ownerId,
          depositPoints: book.depositPoints,
          status: "requested",
          dueDate: new Date(Date.now() + book.maxBorrowDays * 24 * 60 * 60 * 1000),
        },
      })

      await logEvent(tx, {
        actorId: userId,
        entityType: "transaction",
        entityId: transaction.id,
        action: "transaction.requested",
        metadata: { bookId, depositPoints: book.depositPoints },
      })

      return transaction
    })
  } catch (err) {
    // Two requests racing past the check above: the DB's partial unique index
    // (one active request per book+borrower) lets one through.
    if ((err as { code?: string }).code === "P2002") {
      throw new HttpError("You already have a request for this book", 400)
    }
    throw err
  }
}

/**
 * Shared by decline/cancel/expire/supersede: all end a pending request the
 * same way. No points move — a `requested` loan hasn't had its deposit taken
 * yet. `callerId` is null for system-triggered endings (cron expiry,
 * auto-superseding rival requests), matching EventLog's convention for
 * actor-less events.
 */
async function closePendingRequest(
  transaction: Transaction,
  callerId: string | null,
  action: "transaction.declined" | "transaction.cancelled" | "transaction.expired" | "transaction.superseded"
): Promise<Transaction> {
  return prisma.$transaction(async (tx) => {
    // Conditional on still being `requested`, so a decline and a cancel landing
    // at the same moment can't both close the same request.
    const moved = await tx.transaction.updateMany({
      where: { id: transaction.id, status: "requested" },
      data: { status: "cancelled" },
    })
    if (moved.count === 0) throw new HttpError("This request can no longer be cancelled", 400)

    await logEvent(tx, {
      actorId: callerId,
      entityType: "transaction",
      entityId: transaction.id,
      action,
    })

    return tx.transaction.findUniqueOrThrow({ where: { id: transaction.id } })
  })
}

export interface ApproveBorrowResult {
  transaction: Transaction
  /** Other pending requests on the same book, auto-declined with a refund — so the route can notify them. */
  superseded: TransactionWithParties[]
}

export async function approveBorrow(transactionId: string, callerId: string): Promise<ApproveBorrowResult> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId) throw new HttpError("Forbidden", 403)
  if (existing.status !== "requested") {
    throw new HttpError("This request can no longer be approved", 400)
  }

  const transaction = await prisma.$transaction(async (tx) => {
    // Conditional on still being `requested`, so a double-click or a racing
    // cancel can't approve (and charge) the same request twice.
    const moved = await tx.transaction.updateMany({
      where: { id: transactionId, status: "requested" },
      data: { status: "approved", approvedAt: new Date() },
    })
    if (moved.count === 0) throw new HttpError("This request can no longer be approved", 400)

    // The deposit is taken now, not at request time. The balance may have
    // dropped since the borrower asked (other approvals, other spending), so
    // the guard lives in the UPDATE itself rather than a separate read.
    const charged = await tx.userProfile.updateMany({
      where: { id: existing.borrowerId, pointsBalance: { gte: existing.depositPoints } },
      data: { pointsBalance: { decrement: existing.depositPoints } },
    })
    if (charged.count === 0) {
      throw new HttpError(
        "The borrower no longer has enough points for this deposit. Decline the request instead.",
        400
      )
    }

    await tx.pointsLedger.create({
      data: {
        userId: existing.borrowerId,
        transactionId,
        amount: -existing.depositPoints,
        reason: "deposit_hold",
      },
    })

    // Reserve the book so it drops out of Discover and can't be double-requested
    // while this borrow is pending a meetup.
    await tx.book.update({ where: { id: existing.bookId }, data: { status: "unavailable" } })

    return tx.transaction.findUniqueOrThrow({ where: { id: transactionId } })
  })

  await logEvent(prisma, {
    actorId: callerId,
    entityType: "transaction",
    entityId: transaction.id,
    action: "transaction.approved",
  })

  // Any other reader who requested this same book loses out once it's
  // promised to someone else — close their requests rather than leaving them
  // pending against a book that's no longer available.
  const rivals = await prisma.transaction.findMany({
    where: { bookId: existing.bookId, status: "requested", id: { not: transactionId } },
    include: { book: true, borrower: true, owner: true, review: true },
  })

  const superseded: TransactionWithParties[] = []
  for (const rival of rivals) {
    await closePendingRequest(rival, null, "transaction.superseded")
    superseded.push(rival)
  }

  return { transaction, superseded }
}

/**
 * Auto-cancels any `requested` transaction the owner never acted on within
 * REQUEST_EXPIRY_DAYS, so a borrower isn't left waiting on an unresponsive
 * owner. Meant to run on a daily cron — see
 * src/app/api/cron/expire-requests/route.ts.
 */
export async function expireStaleRequests(): Promise<TransactionWithParties[]> {
  const cutoff = new Date(Date.now() - REQUEST_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
  const stale = await prisma.transaction.findMany({
    where: { status: "requested", requestedAt: { lt: cutoff } },
    include: { book: true, borrower: true, owner: true, review: true },
  })

  const expired: TransactionWithParties[] = []
  for (const transaction of stale) {
    await closePendingRequest(transaction, null, "transaction.expired")
    expired.push(transaction)
  }
  return expired
}

export async function declineBorrow(transactionId: string, callerId: string): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId) throw new HttpError("Forbidden", 403)
  if (existing.status !== "requested") {
    throw new HttpError("This request can no longer be declined", 400)
  }

  return closePendingRequest(existing, callerId, "transaction.declined")
}

/**
 * Cancels a loan that hasn't been handed over yet.
 *
 * - `requested`: only the borrower can withdraw; the owner declines instead.
 *   No deposit has been taken yet, so no points move.
 * - `approved` (before the pickup code): either side. The borrower always gets
 *   their full deposit back. A borrower who cancels after the meetup was agreed
 *   forfeits BORROWER_CANCEL_FEE_RATE to the owner. An owner who cancels pays
 *   OWNER_CANCEL_PENALTY_POINTS to the borrower, regardless of meetup stage.
 * - `borrowed` or later: not cancellable — the book is out, so the return is the
 *   only way forward.
 */
export async function cancelBorrowRequest(
  transactionId: string,
  callerId: string,
  reason: string | null = null
): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)

  const isBorrower = existing.borrowerId === callerId
  const isOwner = existing.ownerId === callerId
  if (!isBorrower && !isOwner) throw new HttpError("Forbidden", 403)

  if (existing.status === "requested") {
    if (!isBorrower) throw new HttpError("Decline the request instead of cancelling it", 400)
    return closePendingRequest(existing, callerId, "transaction.cancelled")
  }
  if (existing.status !== "approved") {
    throw new HttpError(
      existing.status === "borrowed"
        ? "The book has been handed over, so it can't be cancelled — return it instead"
        : "This loan can no longer be cancelled",
      400
    )
  }

  const depositPoints = existing.depositPoints
  const borrowerFee =
    isBorrower && existing.meetupStatus === "accepted"
      ? Math.round(depositPoints * BORROWER_CANCEL_FEE_RATE)
      : 0
  const ownerPenalty = isOwner ? OWNER_CANCEL_PENALTY_POINTS : 0
  const now = new Date()

  return prisma.$transaction(async (tx) => {
    // Conditional on still being `approved`, so a pickup landing at the same
    // moment can't be cancelled out from under the borrower.
    const moved = await tx.transaction.updateMany({
      where: { id: transactionId, status: "approved" },
      data: { status: "cancelled", cancelledAt: now, cancelledById: callerId, cancelReason: reason },
    })
    if (moved.count === 0) throw new HttpError("This loan can no longer be cancelled", 400)

    await tx.book.update({ where: { id: existing.bookId }, data: { status: "available" } })
    // Any unused pickup code is now dead — it must not register a handoff.
    await tx.handoffCode.deleteMany({ where: { transactionId, usedAt: null } })

    const ledgerRows: { userId: string; amount: number; reason: PointsReason }[] = [
      { userId: existing.borrowerId, amount: depositPoints, reason: "deposit_refund" },
    ]
    if (borrowerFee > 0) {
      ledgerRows.push({ userId: existing.borrowerId, amount: -borrowerFee, reason: "cancellation_fee" })
      ledgerRows.push({ userId: existing.ownerId, amount: borrowerFee, reason: "cancellation_compensation" })
    }
    if (ownerPenalty > 0) {
      // Paid to the borrower they left hanging, not burned — same "the
      // cancelling side compensates the other" shape as the borrower's fee
      // above, just in the other direction.
      ledgerRows.push({
        userId: existing.ownerId,
        amount: -ownerPenalty,
        reason: "owner_cancellation_penalty",
      })
      ledgerRows.push({
        userId: existing.borrowerId,
        amount: ownerPenalty,
        reason: "cancellation_compensation",
      })
    }

    await tx.pointsLedger.createMany({
      data: ledgerRows.map((row) => ({ ...row, transactionId })),
    })
    await tx.userProfile.update({
      where: { id: existing.borrowerId },
      data: { pointsBalance: { increment: depositPoints - borrowerFee + ownerPenalty } },
    })
    if (borrowerFee > 0 || ownerPenalty > 0) {
      await tx.userProfile.update({
        where: { id: existing.ownerId },
        data: { pointsBalance: { increment: borrowerFee - ownerPenalty } },
      })
    }

    await logEvent(tx, {
      actorId: callerId,
      entityType: "transaction",
      entityId: transactionId,
      action: "transaction.cancelled",
      metadata: { reason, borrowerFee, ownerPenalty, cancelledByOwner: isOwner },
    })

    return tx.transaction.findUniqueOrThrow({ where: { id: transactionId } })
  })
}

export interface ProposeMeetupInput {
  place: string
  latitude: number
  longitude: number
  at?: Date
  note?: string
}

/**
 * Opens a fresh meetup proposal, or counters the other party's pending one.
 * Coordinates are stored exactly as given — never fuzzed — since this is the
 * one place an exact location is meant to be shared, by mutual agreement
 * between the two parties on the transaction (see src/lib/geo/fuzz.ts).
 */
export async function proposeMeetup(
  transactionId: string,
  callerId: string,
  input: ProposeMeetupInput
): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId && existing.borrowerId !== callerId) {
    throw new HttpError("Forbidden", 403)
  }
  if (existing.status !== "approved") {
    throw new HttpError("Meetups can only be arranged after a request is approved", 400)
  }
  if (existing.meetupStatus === "proposed" && existing.meetupProposedById === callerId) {
    throw new HttpError("Waiting for the other side to respond to your proposal", 400)
  }

  const updated = await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      meetupPlace: input.place,
      meetupLatitude: input.latitude,
      meetupLongitude: input.longitude,
      meetupAt: input.at ?? null,
      meetupNote: input.note ?? null,
      meetupStatus: "proposed",
      meetupProposedById: callerId,
      meetupUpdatedAt: new Date(),
    },
  })

  await logEvent(prisma, {
    actorId: callerId,
    entityType: "transaction",
    entityId: transactionId,
    action: "transaction.meetup_proposed",
    metadata: { place: input.place },
  })

  return updated
}

export async function respondToMeetup(
  transactionId: string,
  callerId: string,
  action: "accept" | "decline"
): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId && existing.borrowerId !== callerId) {
    throw new HttpError("Forbidden", 403)
  }
  if (existing.meetupStatus !== "proposed") {
    throw new HttpError("There's no pending meetup proposal", 400)
  }
  if (existing.meetupProposedById === callerId) {
    throw new HttpError("Wait for the other side to respond to your proposal", 400)
  }

  const updated = await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      meetupStatus: action === "accept" ? "accepted" : "declined",
      meetupUpdatedAt: new Date(),
    },
  })

  await logEvent(prisma, {
    actorId: callerId,
    entityType: "transaction",
    entityId: transactionId,
    action: action === "accept" ? "transaction.meetup_accepted" : "transaction.meetup_declined",
  })

  return updated
}

// The `approved → borrowed → returned` transitions live in
// src/lib/api/handoff.ts — they're driven by the owner-generated handoff code,
// which also carries the caller checks and the deposit settlement. (The
// earlier unguarded confirmHandoff/initiateReturn helpers were never wired up
// and are superseded by it.)

export async function getUserTransactions(
  userId: string,
  asBorrower = true
): Promise<TransactionWithParties[]> {
  return prisma.transaction.findMany({
    where: asBorrower ? { borrowerId: userId } : { ownerId: userId },
    include: { book: true, borrower: true, owner: true, review: true },
    orderBy: { requestedAt: "desc" },
  })
}

export async function getTransactionById(id: string): Promise<TransactionWithParties | null> {
  return prisma.transaction.findUnique({
    where: { id },
    include: { book: true, borrower: true, owner: true, review: true },
  })
}

export async function uploadBookPhotos(files: File[]): Promise<string[]> {
  await requireSessionUserId()

  if (files.length > MAX_BOOK_PHOTOS) {
    throw new HttpError(`You can upload at most ${MAX_BOOK_PHOTOS} photos`, 400)
  }
  // Validate every file before storing any, so one bad photo doesn't leave
  // the others orphaned in the bucket.
  const validated = await Promise.all(files.map(validateImageUpload))

  const urls: string[] = []
  for (const { buffer, filename } of validated) {
    urls.push(await storeImage("books", filename, buffer))
  }
  return urls
}
