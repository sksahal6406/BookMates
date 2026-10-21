import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { createVerificationToken } from "@/lib/auth/tokens"
import { sendVerificationEmail } from "@/lib/auth/mailer"
import { EMAIL_VERIFY_TOKEN_TTL_SECONDS } from "@/lib/auth/constants"
import { handleApiError } from "@/lib/api/http-error"

/** Gap between two resend emails, so the button can't be used to spam an inbox. */
const RESEND_COOLDOWN_MS = 60 * 1000

/** Signed-in, unverified accounts only: sends a fresh verification link. */
export async function POST() {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const profile = await prisma.userProfile.findUnique({ where: { id: session.id } })
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    if (profile.emailVerified) {
      return NextResponse.json({ error: "Your email is already verified" }, { status: 400 })
    }

    const recent = await prisma.verificationToken.findFirst({
      where: { userId: profile.id, type: "email_verify", createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
    })
    if (recent) {
      return NextResponse.json({ error: "Please wait a minute before asking for another email" }, { status: 429 })
    }

    const token = await createVerificationToken(profile.id, "email_verify", EMAIL_VERIFY_TOKEN_TTL_SECONDS)
    await sendVerificationEmail(profile.email, token)

    return NextResponse.json({ sent: true })
  } catch (error) {
    return handleApiError(error, "Resend verification error")
  }
}
