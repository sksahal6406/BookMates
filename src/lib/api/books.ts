// Server-only data layer — talks to Postgres directly via Prisma.
// Do not import this from client components; call it from route handlers
// or server components instead.

import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import type { Book, Transaction, PointsLedger, BookCondition, Prisma } from "@prisma/client"

export interface NearbyBooksParams {
  latitude: number
  longitude: number
  radiusMeters?: number
  genre?: string
  language?: string
  condition?: BookCondition
  maxDeposit?: number
  minDeposit?: number
  limit?: number
  offset?: number
}

export interface BookWithDistance extends Book {
  distanceKm: number
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

async function requireSessionUserId(): Promise<string> {
  const session = await getSessionUser()
  if (!session) throw new Error("Not authenticated")
  return session.id
}

export async function getNearbyBooks(params: NearbyBooksParams): Promise<BookWithDistance[]> {
  const {
    latitude,
    longitude,
    radiusMeters = 3000,
    genre,
    language,
    condition,
    maxDeposit,
    minDeposit,
    limit = 20,
    offset = 0,
  } = params

  const books = await prisma.book.findMany({
    where: {
      status: "available",
      depositPoints: { gte: minDeposit ?? 0, ...(maxDeposit ? { lte: maxDeposit } : {}) },
      ...(genre ? { genre: { has: genre } } : {}),
      ...(language ? { language } : {}),
      ...(condition ? { condition } : {}),
    },
    include: { owner: true },
    orderBy: { createdAt: "desc" },
    skip: offset,
    take: limit,
  })

  return books
    .map((book) => ({
      ...book,
      distanceKm: calculateDistance(latitude, longitude, book.latitude, book.longitude),
    }))
    .filter((b) => b.distanceKm * 1000 <= radiusMeters)
}

export async function getBookById(id: string): Promise<Book | null> {
  return prisma.book.findUnique({ where: { id }, include: { owner: true } })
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
