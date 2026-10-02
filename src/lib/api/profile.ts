// Server-only data layer for the current user's own profile — do not import
// from client components.

import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import type { Prisma, UserProfile } from "@prisma/client"

async function requireSessionUserId(): Promise<string> {
  const session = await getSessionUser()
  if (!session) throw new Error("Not authenticated")
  return session.id
}

export async function updateCurrentUserProfile(
  updates: Prisma.UserProfileUncheckedUpdateInput
): Promise<UserProfile> {
  const userId = await requireSessionUserId()
  return prisma.userProfile.update({ where: { id: userId }, data: updates })
}

const AVATAR_UPLOAD_DIR = join(process.cwd(), "public", "uploads", "avatars")

export async function uploadAvatar(file: File): Promise<string> {
  const userId = await requireSessionUserId()

  await mkdir(AVATAR_UPLOAD_DIR, { recursive: true })

  const filename = `${userId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`
  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(join(AVATAR_UPLOAD_DIR, filename), buffer)
  return `/uploads/avatars/${filename}`
}
