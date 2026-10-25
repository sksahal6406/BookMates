import { NextResponse, type NextRequest } from "next/server"
import { prisma } from "@/lib/prisma/client"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"

/**
 * Public, unauthenticated: lets the signup form check a typed referral code
 * before the account exists to attach it to. Deliberately returns almost
 * nothing on a hit (no id, no email) — just enough for "yes, this is a real
 * person" — since a logged-out caller could otherwise probe for codes.
 */
export async function GET(request: NextRequest) {
  try {
    await rateLimit("referral-validate-ip", clientIp(request), 30, 60)

    const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase() ?? ""
    if (!code) {
      return NextResponse.json({ valid: false })
    }

    const referrer = await prisma.userProfile.findUnique({
      where: { referralCode: code },
      select: { name: true, emailVerified: true },
    })
    if (!referrer || !referrer.emailVerified) {
      return NextResponse.json({ valid: false })
    }

    return NextResponse.json({ valid: true, referrerName: referrer.name })
  } catch (error) {
    return handleApiError(error, "Referral validate error")
  }
}
