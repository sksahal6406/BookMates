// Server-only data layer for the current user's own profile — do not import
// from client components.

import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { validateImageUpload } from "@/lib/uploads/image"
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
  await requireSessionUserId()

  const { buffer, filename } = await validateImageUpload(file)

  await mkdir(AVATAR_UPLOAD_DIR, { recursive: true })
  await writeFile(join(AVATAR_UPLOAD_DIR, filename), buffer)
  return `/uploads/avatars/${filename}`
}
