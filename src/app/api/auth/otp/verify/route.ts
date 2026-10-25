import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { verifyEmailOtp } from "@/lib/auth/otp"
import { signAccessToken } from "@/lib/auth/jwt"
import { issueRefreshToken } from "@/lib/auth/tokens"
import { setAuthCookies } from "@/lib/auth/cookies"
import { toPublicUser } from "@/lib/auth/serialize"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { logEvent } from "@/lib/events/log"
import { generateReferralCode } from "@/lib/referral/code"
import { resolveReferrer } from "@/lib/referral/resolve"

// PRD §5.4 — every new account starts with this many points. Kept in sync
// with the password-signup route (src/app/api/auth/signup/route.ts).
const WELCOME_POINTS = 500

const otpVerifySchema = z
  .object({
    email: z.string().email("Invalid email address"),
    code: z.string().length(6, "Code must be 6 digits"),
    purpose: z.enum(["register", "login"]),
    name: z.string().min(2).max(100).optional(),
    referralCode: z.string().max(20).optional(),
  })
  .refine((data) => data.purpose !== "register" || Boolean(data.name), {
    message: "Name is required to register",
    path: ["name"],
  })

export async function POST(request: NextRequest) {
  try {
    // Per-code guess limits live in verifyEmailOtp; this is the per-caller one.
    await rateLimit("otp-verify-ip", clientIp(request), 20, 15 * 60)
    const body = await request.json()
    const { email, code, purpose, name, referralCode } = otpVerifySchema.parse(body)

    const valid = await verifyEmailOtp(email, purpose, code)
    if (!valid) {
      await logEvent(prisma, {
        actorId: null,
        entityType: "auth",
        entityId: email.toLowerCase(),
        action: "auth.otp_verify_failed",
        metadata: { purpose, ip: clientIp(request) },
      })
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 })
    }

    let profile = await prisma.userProfile.findUnique({ where: { email } })

    if (purpose === "register") {
      if (profile) {
        return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 })
      }
      const [newReferralCode, referredById] = await Promise.all([
        generateReferralCode(),
        resolveReferrer(referralCode, email),
      ])
      profile = await prisma.$transaction(async (tx) => {
        const created = await tx.userProfile.create({
          data: {
            email,
            name,
            emailVerified: true,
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
          metadata: { via: "otp", ip: clientIp(request) },
        })
        return created
      })
    } else {
      if (!profile) {
        return NextResponse.json({ error: "No account found with this email" }, { status: 404 })
      }
    }

    const accessToken = await signAccessToken({ sub: profile.id, email: profile.email })
    const refreshToken = await issueRefreshToken(profile.id)

    const cookieStore = await cookies()
    setAuthCookies(cookieStore, { accessToken, refreshToken })

    if (purpose === "login") {
      await logEvent(prisma, {
        actorId: profile.id,
        entityType: "auth",
        entityId: email.toLowerCase(),
        action: "auth.login_success",
        metadata: { via: "otp", ip: clientIp(request) },
      })
    }

    return NextResponse.json({
      message: purpose === "register" ? "Account created successfully" : "Signed in successfully",
      user: toPublicUser(profile),
    })
  } catch (error) {
    return handleApiError(error, "OTP verify error")
  }
}
