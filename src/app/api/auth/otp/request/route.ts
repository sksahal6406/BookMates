import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { createEmailOtp } from "@/lib/auth/otp"
import { sendOtpEmail } from "@/lib/auth/mailer"

const otpRequestSchema = z.object({
  email: z.string().email("Invalid email address"),
  purpose: z.enum(["register", "login"]),
})

export async function POST(request: NextRequest) {
  try {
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
    sendOtpEmail(email, code, purpose).catch((err) => console.error("Failed to send OTP email:", err))

    return NextResponse.json({ message: "A one-time code has been sent to your email." })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("OTP request error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
