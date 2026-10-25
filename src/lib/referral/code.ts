// Server-only: generates the short shareable code stored on
// UserProfile.referralCode. Do not import from client components.

import { randomInt } from "crypto"
import { prisma } from "@/lib/prisma/client"

const CODE_LENGTH = 8
// No 0/O/1/I — avoids codes that are ambiguous when read aloud or hand-typed.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

function randomCode(): string {
  let code = ""
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)]
  }
  return code
}

/** Generates a referral code, retrying on the (astronomically unlikely) collision. */
export async function generateReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode()
    const existing = await prisma.userProfile.findUnique({
      where: { referralCode: code },
      select: { id: true },
    })
    if (!existing) return code
  }
  throw new Error("Could not generate a unique referral code")
}
