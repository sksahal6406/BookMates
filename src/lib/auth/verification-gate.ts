// Server-only: what an unverified account may not do. Browsing is open to
// everyone signed in; listing a book and requesting one are the two actions
// that put a real person's book or deposit on the line, so they wait for a
// verified email.

import { prisma } from "@/lib/prisma/client"
import { HttpError } from "@/lib/api/http-error"

export const EMAIL_NOT_VERIFIED_MESSAGE = "Verify your email to do that — check your inbox for the link"

export async function assertEmailVerified(userId: string): Promise<void> {
  const profile = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { emailVerified: true },
  })
  if (!profile) throw new HttpError("Profile not found", 404)
  if (!profile.emailVerified) throw new HttpError(EMAIL_NOT_VERIFIED_MESSAGE, 403)
}
