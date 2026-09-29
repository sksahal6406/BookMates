import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { createVerificationToken } from "@/lib/auth/tokens"
import { sendPasswordResetEmail } from "@/lib/auth/mailer"
import { PASSWORD_RESET_TOKEN_TTL_SECONDS } from "@/lib/auth/constants"

const resetPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = resetPasswordSchema.parse(body)

    const profile = await prisma.userProfile.findUnique({ where: { email } })

    // Always return success, whether or not the account exists, so this
    // endpoint can't be used to enumerate registered emails.
    if (profile) {
      const token = await createVerificationToken(
        profile.id,
        "password_reset",
        PASSWORD_RESET_TOKEN_TTL_SECONDS
      )
      sendPasswordResetEmail(profile.email, token).catch((err) =>
        console.error("Failed to send password reset email:", err)
      )
    }

    return NextResponse.json({
      message: "If an account exists for that email, a reset link has been sent.",
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Reset password error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
