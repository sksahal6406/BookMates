import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { createEmailOtp } from "@/lib/auth/otp"
import { sendOtpEmail } from "@/lib/auth/mailer"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"

const otpRequestSchema = z.object({
  email: z.string().email("Invalid email address"),
  purpose: z.enum(["register", "login"]),
})

export async function POST(request: NextRequest) {
  try {
    // Per-email code limits live in createEmailOtp; this is the per-caller one.
    await rateLimit("otp-request-ip", clientIp(request), 10, 60 * 60)
    const body = await request.json()
    const { email, purpose } = otpRequestSchema.parse(body)

    const existing = await prisma.userProfile.findUnique({ where: { email } })

    if (purpose === "register" && existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 })
    }
    if (purpose === "login" && !existing) {
      return NextResponse.json({ error: "No account found with this email" }, { status: 404 })
    }

    const code = await createEmailOtp(email, purpose)
    await sendOtpEmail(email, code, purpose).catch((err) => console.error("Failed to send OTP email:", err))

    return NextResponse.json({ message: "A one-time code has been sent to your email." })
  } catch (error) {
    // Also maps the "too many codes" HttpError (429) instead of a generic 500.
    return handleApiError(error, "OTP request error")
  }
}
