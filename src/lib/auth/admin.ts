// Server-only: the admin gate for /api/admin/*. isAdmin is a plain DB column
// on UserProfile, granted manually via Prisma Studio — there's no self-serve
// way to become an admin, and it is never trusted from a client-supplied flag
// or JWT claim, only re-checked here against the database on every call.

import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "./session"
import { HttpError } from "@/lib/api/http-error"

export async function requireAdmin(): Promise<{ id: string; email: string }> {
  const session = await getSessionUser()
  if (!session) {
    throw new HttpError("Unauthorized", 401)
  }

  const profile = await prisma.userProfile.findUnique({
    where: { id: session.id },
    select: { isAdmin: true },
  })

  if (!profile?.isAdmin) {
    throw new HttpError("Forbidden", 403)
  }

  return session
}
