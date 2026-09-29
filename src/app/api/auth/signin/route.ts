import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { verifyPassword } from "@/lib/auth/password"
import { signAccessToken } from "@/lib/auth/jwt"
import { issueRefreshToken } from "@/lib/auth/tokens"
import { setAuthCookies } from "@/lib/auth/cookies"
import { toPublicUser } from "@/lib/auth/serialize"

const signinSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = signinSchema.parse(body)

    const profile = await prisma.userProfile.findUnique({ where: { email } })
    if (!profile || !profile.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password. This account may only support sign-in with a one-time code." },
        { status: 401 }
      )
    }
    if (!(await verifyPassword(password, profile.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const accessToken = await signAccessToken({ sub: profile.id, email: profile.email })
    const refreshToken = await issueRefreshToken(profile.id)

    const cookieStore = await cookies()
    setAuthCookies(cookieStore, { accessToken, refreshToken })

    return NextResponse.json({
      message: "Signed in successfully",
      user: toPublicUser(profile),
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Signin error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
