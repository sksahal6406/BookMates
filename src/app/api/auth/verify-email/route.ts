import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma/client"
import { consumeVerificationToken } from "@/lib/auth/tokens"

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin

  if (!token) {
    return NextResponse.redirect(`${appUrl}/auth/login?verify_error=missing_token`)
  }

  const consumed = await consumeVerificationToken(token, "email_verify")
  if (!consumed) {
    return NextResponse.redirect(`${appUrl}/auth/login?verify_error=invalid_token`)
  }

  await prisma.userProfile.update({
    where: { id: consumed.userId },
    data: { emailVerified: true },
  })

  return NextResponse.redirect(`${appUrl}/dashboard?verified=true`)
}
