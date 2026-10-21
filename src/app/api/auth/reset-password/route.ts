import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { createVerificationToken } from "@/lib/auth/tokens"
import { sendPasswordResetEmail } from "@/lib/auth/mailer"
import { PASSWORD_RESET_TOKEN_TTL_SECONDS } from "@/lib/auth/constants"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { logEvent } from "@/lib/events/log"

const resetPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
})

export async function POST(request: NextRequest) {
  try {
    await rateLimit("reset-ip", clientIp(request), 10, 60 * 60)
    const body = await request.json()
    const { email } = resetPasswordSchema.parse(body)
    await rateLimit("reset-email", email.toLowerCase(), 3, 15 * 60)

    const profile = await prisma.userProfile.findUnique({ where: { email } })

    // Always return success, whether or not the account exists, so this
    // endpoint can't be used to enumerate registered emails.
    if (profile) {
      const token = await createVerificationToken(
        profile.id,
        "password_reset",
        PASSWORD_RESET_TOKEN_TTL_SECONDS
      )
      await sendPasswordResetEmail(profile.email, token).catch((err) =>
        console.error("Failed to send password reset email:", err)
      )
      await logEvent(prisma, {
        actorId: profile.id,
        entityType: "auth",
        entityId: email.toLowerCase(),
        action: "auth.password_reset_requested",
        metadata: { ip: clientIp(request) },
      })
    }

    return NextResponse.json({
      message: "If an account exists for that email, a reset link has been sent.",
    })
  } catch (error) {
    return handleApiError(error, "Reset password error")
  }
}
