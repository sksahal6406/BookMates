import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { hashPassword } from "@/lib/auth/password"
import { consumeVerificationToken, revokeAllRefreshTokensForUser } from "@/lib/auth/tokens"
import { clearAuthCookies } from "@/lib/auth/cookies"

const updatePasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, password } = updatePasswordSchema.parse(body)

    const consumed = await consumeVerificationToken(token, "password_reset")
    if (!consumed) {
      return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)
    await prisma.userProfile.update({
      where: { id: consumed.userId },
      data: { passwordHash },
    })

    // Force re-login everywhere, including whatever session made this request.
    await revokeAllRefreshTokensForUser(consumed.userId)
    const cookieStore = await cookies()
    clearAuthCookies(cookieStore)

    return NextResponse.json({ message: "Password updated successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Update password error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
