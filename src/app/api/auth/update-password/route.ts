import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { hashPassword } from "@/lib/auth/password"
import { consumeVerificationToken, revokeAllRefreshTokensForUser } from "@/lib/auth/tokens"
import { clearAuthCookies } from "@/lib/auth/cookies"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { logEvent } from "@/lib/events/log"

const updatePasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export async function POST(request: NextRequest) {
  try {
    // Mirrors the limit on /reset-password — this is the other half of the
    // same account-takeover surface, so it gets the same per-IP throttle.
    await rateLimit("update-password-ip", clientIp(request), 10, 60 * 60)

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

    await logEvent(prisma, {
      actorId: consumed.userId,
      entityType: "user",
      entityId: consumed.userId,
      action: "auth.password_reset_completed",
      metadata: { ip: clientIp(request) },
    })

    return NextResponse.json({ message: "Password updated successfully" })
  } catch (error) {
    return handleApiError(error, "Update password error")
  }
}
