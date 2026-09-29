import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { revokeRefreshToken } from "@/lib/auth/tokens"
import { clearAuthCookies, REFRESH_TOKEN_COOKIE } from "@/lib/auth/cookies"

export async function POST() {
  try {
    const cookieStore = await cookies()
    const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value

    if (refreshToken) {
      await revokeRefreshToken(refreshToken)
    }

    clearAuthCookies(cookieStore)

    return NextResponse.json({ message: "Signed out successfully" })
  } catch (error) {
    console.error("Signout error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
