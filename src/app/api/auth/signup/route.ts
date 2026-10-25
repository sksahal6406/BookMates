import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { hashPassword } from "@/lib/auth/password"
import { signAccessToken } from "@/lib/auth/jwt"
import { issueRefreshToken, createVerificationToken } from "@/lib/auth/tokens"
import { setAuthCookies } from "@/lib/auth/cookies"
import { sendVerificationEmail } from "@/lib/auth/mailer"
import { toPublicUser } from "@/lib/auth/serialize"
import { EMAIL_VERIFY_TOKEN_TTL_SECONDS } from "@/lib/auth/constants"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { logEvent } from "@/lib/events/log"
import { generateReferralCode } from "@/lib/referral/code"
import { resolveReferrer } from "@/lib/referral/resolve"

// PRD §5.4 — every new account starts with this many points.
const WELCOME_POINTS = 500

const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  referralCode: z.string().max(20).optional(),
})

export async function POST(request: NextRequest) {
  try {
    await rateLimit("signup-ip", clientIp(request), 10, 60 * 60)
    const body = await request.json()
    const { name, email, password, referralCode } = signupSchema.parse(body)
    await rateLimit("signup-email", email.toLowerCase(), 3, 15 * 60)

    const existing = await prisma.userProfile.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 })
    }

    const passwordHash = await hashPassword(password)
    const [newReferralCode, referredById] = await Promise.all([
      generateReferralCode(),
      resolveReferrer(referralCode, email),
    ])
    const profile = await prisma.$transaction(async (tx) => {
      const created = await tx.userProfile.create({
        data: {
          email,
          passwordHash,
          name,
          pointsBalance: WELCOME_POINTS,
          referralCode: newReferralCode,
          referredById,
        },
      })
      await tx.pointsLedger.create({
        data: { userId: created.id, amount: WELCOME_POINTS, reason: "welcome" },
      })
      await logEvent(tx, {
        actorId: created.id,
        entityType: "user",
        entityId: created.id,
        action: "auth.signup",
        metadata: { ip: clientIp(request) },
      })
      return created
    })

    const verifyToken = await createVerificationToken(
      profile.id,
      "email_verify",
      EMAIL_VERIFY_TOKEN_TTL_SECONDS
    )
    await sendVerificationEmail(profile.email, verifyToken).catch((err) =>
      console.error("Failed to send verification email:", err)
    )

    const accessToken = await signAccessToken({ sub: profile.id, email: profile.email })
    const refreshToken = await issueRefreshToken(profile.id)

    const cookieStore = await cookies()
    setAuthCookies(cookieStore, { accessToken, refreshToken })

    return NextResponse.json({
      message: "Account created successfully. Please check your email to verify.",
      user: toPublicUser(profile),
    })
  } catch (error) {
    return handleApiError(error, "Signup error")
  }
}
