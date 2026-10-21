// Server-only data layer for the current user's own profile — do not import
// from client components.

import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { validateImageUpload } from "@/lib/uploads/image"
import { storeImage } from "@/lib/uploads/storage"
import { logEvent } from "@/lib/events/log"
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
  const updated = await prisma.userProfile.update({ where: { id: userId }, data: updates })
  // Field names only, never values — a profile edit can carry freeform bio
  // text and this table isn't access-controlled like the profile itself is.
  await logEvent(prisma, {
    actorId: userId,
    entityType: "user",
    entityId: userId,
    action: "profile.updated",
    metadata: { fields: Object.keys(updates) },
  })
  return updated
}

export async function uploadAvatar(file: File): Promise<string> {
  const userId = await requireSessionUserId()

  const { buffer, filename } = await validateImageUpload(file)
  const url = await storeImage("avatars", filename, buffer)
  await logEvent(prisma, {
    actorId: userId,
    entityType: "user",
    entityId: userId,
    action: "profile.avatar_updated",
  })
  return url
}
