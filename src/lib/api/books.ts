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
import type { Book, Transaction, PointsLedger, BookCondition, Prisma, UserProfile } from "@prisma/client"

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
  if (!book) throw new Error("Book not found")

  const profile = await prisma.userProfile.findUnique({ where: { id: userId } })
  if (!profile || profile.pointsBalance < book.depositPoints) {
    throw new Error("Insufficient points for deposit")
  }

  return prisma.transaction.create({
    data: {
      bookId,
      borrowerId: userId,
      ownerId: book.ownerId,
      depositPoints: book.depositPoints,
      status: "requested",
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  })
}

export async function approveBorrow(transactionId: string): Promise<Transaction> {
  return prisma.transaction.update({
    where: { id: transactionId },
    data: { status: "approved", approvedAt: new Date() },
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

export async function getUserTransactions(userId: string, asBorrower = true): Promise<Transaction[]> {
  return prisma.transaction.findMany({
    where: asBorrower ? { borrowerId: userId } : { ownerId: userId },
    include: { book: true, borrower: true, owner: true },
    orderBy: { requestedAt: "desc" },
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
