// Server-only data layer for the Ahmedabad Authors directory. Do not import
// this from client components; call it from route handlers or server
// components instead. Mirrors src/lib/api/books.ts's shape — ownership
// checks happen in the route, not here.
//
// getPublicAuthors/getPublicAuthorBySlug hardcode `status: "approved"` and
// never accept a caller-supplied status: this is the one chokepoint that
// keeps pending/rejected/unpublished profiles off every public surface
// (directory, detail page, sitemap). Admin-only reads/writes go through the
// separate getAuthorsForAdmin/setAuthorStatus, only ever called after
// requireAdmin() in the route.

import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { HttpError } from "@/lib/api/http-error"
import { validateImageUpload } from "@/lib/uploads/image"
import { storeImage } from "@/lib/uploads/storage"
import { generateAuthorSlug } from "@/lib/authors/slug"
import { sendAuthorContactRelay } from "@/lib/auth/mailer"
import type { AuthorApplicationInput, WorkInput } from "@/lib/authors/schema"
import type { Author, AuthorStatus, Prisma, Work, WorkType } from "@prisma/client"

async function requireSessionUserId(): Promise<string> {
  const session = await getSessionUser()
  if (!session) throw new HttpError("Unauthorized", 401)
  return session.id
}

export type AuthorWithWorks = Author & { works: Work[] }

export async function getAuthorByUserId(userId: string): Promise<AuthorWithWorks | null> {
  return prisma.author.findUnique({
    where: { userId },
    include: { works: { orderBy: { sortOrder: "asc" } } },
  })
}

export async function createAuthorApplication(input: AuthorApplicationInput): Promise<Author> {
  const userId = await requireSessionUserId()

  const existing = await prisma.author.findUnique({ where: { userId } })
  if (existing) {
    throw new HttpError("You already have an author profile", 400)
  }

  const slug = await generateAuthorSlug(input.displayName)

  return prisma.author.create({
    data: {
      userId,
      slug,
      displayName: input.displayName,
      bio: input.bio,
      area: input.area,
      languages: input.languages,
      genres: input.genres,
      links: input.links as Prisma.InputJsonValue,
      status: "pending",
    },
  })
}

export async function updateOwnAuthorProfile(
  updates: Partial<AuthorApplicationInput> & { photo?: string }
): Promise<Author> {
  const userId = await requireSessionUserId()
  const existing = await prisma.author.findUnique({ where: { userId } })
  if (!existing) throw new HttpError("Author profile not found", 404)

  return prisma.author.update({
    where: { id: existing.id },
    data: {
      ...(updates.displayName !== undefined ? { displayName: updates.displayName } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.area !== undefined ? { area: updates.area } : {}),
      ...(updates.languages !== undefined ? { languages: updates.languages } : {}),
      ...(updates.genres !== undefined ? { genres: updates.genres } : {}),
      ...(updates.links !== undefined ? { links: updates.links as Prisma.InputJsonValue } : {}),
      ...(updates.photo !== undefined ? { photo: updates.photo } : {}),
    },
  })
}

export async function uploadAuthorPhoto(file: File): Promise<string> {
  await requireSessionUserId()
  const { buffer, filename } = await validateImageUpload(file)
  return storeImage("authors", filename, buffer)
}

export async function uploadWorkCover(file: File): Promise<string> {
  await requireSessionUserId()
  const { buffer, filename } = await validateImageUpload(file)
  return storeImage("works", filename, buffer)
}

async function requireOwnAuthor(userId: string): Promise<Author> {
  const author = await prisma.author.findUnique({ where: { userId } })
  if (!author) throw new HttpError("Author profile not found", 404)
  return author
}

export async function createWork(input: WorkInput & { cover?: string }): Promise<Work> {
  const userId = await requireSessionUserId()
  const author = await requireOwnAuthor(userId)

  const last = await prisma.work.findFirst({
    where: { authorId: author.id },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  })

  return prisma.work.create({
    data: {
      authorId: author.id,
      type: input.type,
      title: input.title,
      description: input.description,
      year: input.year,
      externalUrl: input.externalUrl,
      cover: input.cover,
      sortOrder: (last?.sortOrder ?? -1) + 1,
    },
  })
}

async function requireOwnWork(userId: string, workId: string): Promise<Work> {
  const author = await requireOwnAuthor(userId)
  const work = await prisma.work.findUnique({ where: { id: workId } })
  if (!work || work.authorId !== author.id) throw new HttpError("Work not found", 404)
  return work
}

export async function updateWork(
  workId: string,
  updates: Partial<WorkInput> & { cover?: string }
): Promise<Work> {
  const userId = await requireSessionUserId()
  await requireOwnWork(userId, workId)

  return prisma.work.update({
    where: { id: workId },
    data: {
      ...(updates.type !== undefined ? { type: updates.type } : {}),
      ...(updates.title !== undefined ? { title: updates.title } : {}),
      ...(updates.description !== undefined ? { description: updates.description } : {}),
      ...(updates.year !== undefined ? { year: updates.year } : {}),
      ...(updates.externalUrl !== undefined ? { externalUrl: updates.externalUrl } : {}),
      ...(updates.cover !== undefined ? { cover: updates.cover } : {}),
    },
  })
}

export async function deleteWork(workId: string): Promise<void> {
  const userId = await requireSessionUserId()
  await requireOwnWork(userId, workId)
  await prisma.work.delete({ where: { id: workId } })
}

export async function reorderWorks(orderedIds: string[]): Promise<void> {
  const userId = await requireSessionUserId()
  const author = await requireOwnAuthor(userId)

  const owned = await prisma.work.findMany({
    where: { authorId: author.id },
    select: { id: true },
  })
  const ownedIds = new Set(owned.map((w) => w.id))
  if (orderedIds.length !== ownedIds.size || !orderedIds.every((id) => ownedIds.has(id))) {
    throw new HttpError("Work list doesn't match your works", 400)
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.work.update({ where: { id }, data: { sortOrder: index } })
    )
  )
}

export interface PublicAuthorFilters {
  q?: string
  language?: string
  genre?: string
  type?: WorkType
  page?: number
}

const PAGE_SIZE = 24

export async function getPublicAuthors(
  filters: PublicAuthorFilters
): Promise<{ authors: AuthorWithWorks[]; hasMore: boolean }> {
  const { q, language, genre, type, page = 1 } = filters

  const where: Prisma.AuthorWhereInput = {
    status: "approved",
    ...(language ? { languages: { has: language } } : {}),
    ...(genre ? { genres: { has: genre } } : {}),
    ...(type ? { works: { some: { type } } } : {}),
    ...(q
      ? {
          OR: [
            { displayName: { contains: q, mode: "insensitive" as const } },
            { bio: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  }

  const [authors, total] = await Promise.all([
    prisma.author.findMany({
      where,
      include: { works: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.author.count({ where }),
  ])

  return { authors, hasMore: page * PAGE_SIZE < total }
}

export async function getPublicAuthorBySlug(slug: string): Promise<AuthorWithWorks | null> {
  const author = await prisma.author.findUnique({
    where: { slug },
    include: { works: { orderBy: { sortOrder: "asc" } } },
  })
  if (!author || author.status !== "approved") return null
  return author
}

/** Every approved author's slug — for the sitemap. Never any other status. */
export async function getApprovedAuthorSlugs(): Promise<{ slug: string; updatedAt: Date }[]> {
  return prisma.author.findMany({
    where: { status: "approved" },
    select: { slug: true, updatedAt: true },
  })
}

export interface AdminAuthorFilters {
  status?: AuthorStatus
}

export async function getAuthorsForAdmin(filters: AdminAuthorFilters): Promise<AuthorWithWorks[]> {
  return prisma.author.findMany({
    where: filters.status ? { status: filters.status } : {},
    include: { works: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  })
}

export async function setAuthorStatus(
  authorId: string,
  status: AuthorStatus,
  rejectionReason?: string
): Promise<Author> {
  return prisma.author.update({
    where: { id: authorId },
    data: { status, rejectionReason: status === "rejected" ? rejectionReason ?? null : null },
  })
}

/** Admin edit of an author's own profile fields — e.g. fixing a flagged bio. Status changes go through setAuthorStatus. */
export async function adminUpdateAuthorProfile(
  authorId: string,
  updates: Partial<AuthorApplicationInput>
): Promise<Author> {
  return prisma.author.update({
    where: { id: authorId },
    data: {
      ...(updates.displayName !== undefined ? { displayName: updates.displayName } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.area !== undefined ? { area: updates.area } : {}),
      ...(updates.languages !== undefined ? { languages: updates.languages } : {}),
      ...(updates.genres !== undefined ? { genres: updates.genres } : {}),
      ...(updates.links !== undefined ? { links: updates.links as Prisma.InputJsonValue } : {}),
    },
  })
}

/** Rate limiting is the caller's responsibility (src/lib/rate-limit.ts), before this runs. */
export async function sendAuthorContactMessage(
  authorId: string,
  workId: string | undefined,
  message: string
): Promise<void> {
  const fromUserId = await requireSessionUserId()

  const author = await prisma.author.findUnique({
    where: { id: authorId },
    include: { user: true },
  })
  if (!author || author.status !== "approved") {
    throw new HttpError("Author not found", 404)
  }

  if (workId) {
    const work = await prisma.work.findUnique({ where: { id: workId } })
    if (!work || work.authorId !== authorId) {
      throw new HttpError("Work not found", 404)
    }
  }

  const fromUser = await prisma.userProfile.findUnique({ where: { id: fromUserId } })
  if (!fromUser) throw new HttpError("Unauthorized", 401)

  let deliveryStatus: "sent" | "failed" = "sent"
  try {
    await sendAuthorContactRelay(
      author.user.email,
      author.displayName,
      fromUser.name ?? fromUser.email,
      fromUser.email,
      message
    )
  } catch (err) {
    console.error("Failed to relay author contact message:", err)
    deliveryStatus = "failed"
  }

  await prisma.authorMessage.create({
    data: { authorId, fromUserId, workId, message, deliveryStatus },
  })
}

export async function getMessagesForAdmin() {
  return prisma.authorMessage.findMany({
    include: {
      author: { select: { id: true, displayName: true, slug: true } },
      fromUser: { select: { id: true, name: true, email: true } },
      work: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  })
}
