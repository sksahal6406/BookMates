// Server-only data layer — talks to Postgres directly via Prisma.
// Do not import this from client components; call it from route handlers
// or server components instead.

import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { boundingBox, distanceKm, type LatLng } from "@/lib/geo/distance"
import { FUZZ_MAX_SHIFT_METERS, fuzzLocation } from "@/lib/geo/fuzz"
import { DEFAULT_RADIUS } from "@/lib/geo/constants"
import type { NearbyBook } from "@/lib/discover/types"
import { HttpError } from "@/lib/api/http-error"
import type { Book, Transaction, PointsLedger, BookCondition, Prisma, UserProfile } from "@prisma/client"

export type TransactionWithParties = Transaction & {
  book: Book
  borrower: UserProfile
  owner: UserProfile
}

export interface NearbyBooksParams {
  /** Viewer's own id — their books are excluded from their Discover results. */
  viewerId: string
  latitude: number
  longitude: number
  radiusMeters?: number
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
  const box = boundingBox(viewer, radiusMeters + FUZZ_MAX_SHIFT_METERS)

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
    .filter((book) => book.distanceKm * 1000 <= radiusMeters)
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
  return prisma.book.create({ data: { ...book, ownerId: userId } })
}

export async function updateBook(
  id: string,
  updates: Prisma.BookUncheckedUpdateInput
): Promise<Book> {
  return prisma.book.update({ where: { id }, data: updates })
}

export async function deleteBook(id: string): Promise<void> {
  await prisma.book.delete({ where: { id } })
}

export async function getUserBooks(userId: string): Promise<Book[]> {
  return prisma.book.findMany({ where: { ownerId: userId }, orderBy: { createdAt: "desc" } })
}

export async function requestBorrow(bookId: string): Promise<Transaction> {
  const userId = await requireSessionUserId()

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) throw new HttpError("Book not found", 404)
  if (book.ownerId === userId) throw new HttpError("You can't borrow your own book", 400)
  if (book.status !== "available") throw new HttpError("This book isn't available to borrow", 400)

  const profile = await prisma.userProfile.findUnique({ where: { id: userId } })
  if (!profile || profile.pointsBalance < book.depositPoints) {
    throw new HttpError("Insufficient points for deposit", 400)
  }

  return prisma.$transaction(async (tx) => {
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

    await tx.userProfile.update({
      where: { id: userId },
      data: { pointsBalance: { decrement: book.depositPoints } },
    })

    await tx.pointsLedger.create({
      data: {
        userId,
        transactionId: transaction.id,
        amount: -book.depositPoints,
        reason: "deposit_hold",
      },
    })

    return transaction
  })
}

/** Shared by decline/cancel: both end a pending request the same way — refund the held deposit. */
async function cancelWithRefund(transactionId: string): Promise<Transaction> {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.update({
      where: { id: transactionId },
      data: { status: "cancelled" },
    })

    await tx.userProfile.update({
      where: { id: updated.borrowerId },
      data: { pointsBalance: { increment: updated.depositPoints } },
    })

    await tx.pointsLedger.create({
      data: {
        userId: updated.borrowerId,
        transactionId: updated.id,
        amount: updated.depositPoints,
        reason: "deposit_refund",
      },
    })

    return updated
  })
}

export async function approveBorrow(transactionId: string, callerId: string): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId) throw new HttpError("Forbidden", 403)
  if (existing.status !== "requested") {
    throw new HttpError("This request can no longer be approved", 400)
  }

  const [transaction] = await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transactionId },
      data: { status: "approved", approvedAt: new Date() },
    }),
    // Reserve the book so it drops out of Discover and can't be double-requested
    // while this borrow is pending a meetup.
    prisma.book.update({ where: { id: existing.bookId }, data: { status: "unavailable" } }),
  ])

  return transaction
}

export async function declineBorrow(transactionId: string, callerId: string): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.ownerId !== callerId) throw new HttpError("Forbidden", 403)
  if (existing.status !== "requested") {
    throw new HttpError("This request can no longer be declined", 400)
  }

  return cancelWithRefund(transactionId)
}

export async function cancelBorrowRequest(transactionId: string, callerId: string): Promise<Transaction> {
  const existing = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!existing) throw new HttpError("Transaction not found", 404)
  if (existing.borrowerId !== callerId) throw new HttpError("Forbidden", 403)
  if (existing.status !== "requested") {
    throw new HttpError("This request can no longer be cancelled", 400)
  }

  return cancelWithRefund(transactionId)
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

  return prisma.transaction.update({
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

  return prisma.transaction.update({
    where: { id: transactionId },
    data: {
      meetupStatus: action === "accept" ? "accepted" : "declined",
      meetupUpdatedAt: new Date(),
    },
  })
}

export async function confirmHandoff(transactionId: string): Promise<Transaction> {
  return prisma.transaction.update({
    where: { id: transactionId },
    data: { status: "borrowed", borrowedAt: new Date() },
  })
}

export async function initiateReturn(transactionId: string): Promise<Transaction> {
  return prisma.transaction.update({
    where: { id: transactionId },
    data: { status: "returned", returnedAt: new Date() },
  })
}

export async function getUserTransactions(
  userId: string,
  asBorrower = true
): Promise<TransactionWithParties[]> {
  return prisma.transaction.findMany({
    where: asBorrower ? { borrowerId: userId } : { ownerId: userId },
    include: { book: true, borrower: true, owner: true },
    orderBy: { requestedAt: "desc" },
  })
}

export async function getTransactionById(id: string): Promise<TransactionWithParties | null> {
  return prisma.transaction.findUnique({
    where: { id },
    include: { book: true, borrower: true, owner: true },
  })
}

export async function getPointsLedger(userId: string): Promise<PointsLedger[]> {
  return prisma.pointsLedger.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })
}

export async function submitReview(
  transactionId: string,
  rating: number,
  comment: string | null
): Promise<void> {
  const userId = await requireSessionUserId()

  const txn = await prisma.transaction.findUnique({ where: { id: transactionId } })
  if (!txn) throw new Error("Transaction not found")

  const isBorrower = txn.borrowerId === userId
  const toUserId = isBorrower ? txn.ownerId : txn.borrowerId

  await prisma.review.create({
    data: { transactionId, fromUserId: userId, toUserId, rating, comment },
  })

  await prisma.transaction.update({
    where: { id: transactionId },
    data: isBorrower
      ? { borrowerRating: rating, borrowerReview: comment }
      : { ownerRating: rating, ownerReview: comment },
  })
}

const UPLOAD_DIR = join(process.cwd(), "public", "uploads", "books")

export async function uploadBookPhotos(files: File[]): Promise<string[]> {
  const userId = await requireSessionUserId()

  await mkdir(UPLOAD_DIR, { recursive: true })

  const urls: string[] = []
  for (const file of files) {
    const filename = `${userId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(join(UPLOAD_DIR, filename), buffer)
    urls.push(`/uploads/books/${filename}`)
  }
  return urls
}
