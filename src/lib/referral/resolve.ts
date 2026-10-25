// Server-only: resolves a signup-time referral code to a referrer id. Do not
// import from client components.

import { prisma } from "@/lib/prisma/client"
import { rateLimit } from "@/lib/rate-limit"

/**
 * Looks up the referrer for a referral code supplied at signup. Returns null
 * — never throws — for a missing/unknown/self code, an unverified referrer,
 * or a code getting hit too fast to plausibly be individual people signing
 * up (a burst-farming guard). Signup itself is never blocked by any of this;
 * an unresolved code just means no `referredById` gets attached.
 */
export async function resolveReferrer(
  referralCode: string | undefined | null,
  signupEmail: string
): Promise<string | null> {
  if (!referralCode) return null
  const code = referralCode.trim().toUpperCase()
  if (!code) return null

  try {
    await rateLimit("referral-code", code, 10, 60 * 60)
  } catch {
    return null
  }

  const referrer = await prisma.userProfile.findUnique({
    where: { referralCode: code },
    select: { id: true, email: true, emailVerified: true },
  })
  if (!referrer || !referrer.emailVerified) return null
  if (referrer.email.toLowerCase() === signupEmail.toLowerCase()) return null

  return referrer.id
}
