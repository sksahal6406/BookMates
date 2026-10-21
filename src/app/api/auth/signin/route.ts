import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { verifyPassword } from "@/lib/auth/password"
import { signAccessToken } from "@/lib/auth/jwt"
import { issueRefreshToken } from "@/lib/auth/tokens"
import { setAuthCookies } from "@/lib/auth/cookies"
import { toPublicUser } from "@/lib/auth/serialize"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { logEvent } from "@/lib/events/log"

const signinSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

export async function POST(request: NextRequest) {
  try {
    // Before the (slow) password hash, so a flood can't be used to burn CPU.
    await rateLimit("signin-ip", clientIp(request), 20, 15 * 60)
    const body = await request.json()
    const { email, password } = signinSchema.parse(body)
    await rateLimit("signin-email", email.toLowerCase(), 5, 15 * 60)

    const profile = await prisma.userProfile.findUnique({ where: { email } })
    if (!profile || !profile.passwordHash) {
      await logEvent(prisma, {
        actorId: profile?.id ?? null,
        entityType: "auth",
        entityId: email.toLowerCase(),
        action: "auth.login_failed",
        metadata: { reason: "no_password_account", ip: clientIp(request) },
      })
      return NextResponse.json(
        { error: "Invalid email or password. This account may only support sign-in with a one-time code." },
        { status: 401 }
      )
    }
    if (!(await verifyPassword(password, profile.passwordHash))) {
      await logEvent(prisma, {
        actorId: profile.id,
        entityType: "auth",
        entityId: email.toLowerCase(),
        action: "auth.login_failed",
        metadata: { reason: "wrong_password", ip: clientIp(request) },
      })
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const accessToken = await signAccessToken({ sub: profile.id, email: profile.email })
    const refreshToken = await issueRefreshToken(profile.id)

    const cookieStore = await cookies()
    setAuthCookies(cookieStore, { accessToken, refreshToken })

    await logEvent(prisma, {
      actorId: profile.id,
      entityType: "auth",
      entityId: email.toLowerCase(),
      action: "auth.login_success",
      metadata: { ip: clientIp(request) },
    })

    return NextResponse.json({
      message: "Signed in successfully",
      user: toPublicUser(profile),
    })
  } catch (error) {
    return handleApiError(error, "Signin error")
  }
}
