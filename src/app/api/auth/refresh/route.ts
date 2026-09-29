import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { signAccessToken } from "@/lib/auth/jwt"
import { rotateRefreshToken } from "@/lib/auth/tokens"
import { setAuthCookies, clearAuthCookies, REFRESH_TOKEN_COOKIE } from "@/lib/auth/cookies"

export async function POST() {
  try {
    const cookieStore = await cookies()
    const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value

    if (!refreshToken) {
      return NextResponse.json({ error: "No refresh token" }, { status: 401 })
    }

    const rotated = await rotateRefreshToken(refreshToken)
    if (!rotated) {
      clearAuthCookies(cookieStore)
      return NextResponse.json({ error: "Invalid or expired refresh token" }, { status: 401 })
    }

    const accessToken = await signAccessToken({ sub: rotated.userId, email: rotated.email })
    setAuthCookies(cookieStore, { accessToken, refreshToken: rotated.newRawToken })

    return NextResponse.json({ message: "Session refreshed" })
  } catch (error) {
    console.error("Refresh error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
