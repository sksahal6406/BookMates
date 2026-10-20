import { randomInt } from "crypto"
import { prisma } from "@/lib/prisma/client"
import type { OtpPurpose } from "@prisma/client"
import { sha256Hex } from "./crypto"
import { HttpError } from "@/lib/api/http-error"
import {
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_REQUEST_WINDOW_SECONDS,
  OTP_MAX_REQUESTS_PER_WINDOW,
} from "./constants"

function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0")
}

export async function createEmailOtp(email: string, purpose: OtpPurpose): Promise<string> {
  // Cap how many codes one address can request. Every fresh code comes with a
  // fresh set of guesses, so unlimited requests would make the per-code attempt
  // limit meaningless. Old rows are kept (see below) so they count here.
  const recent = await prisma.emailOtp.count({
    where: { email, purpose, createdAt: { gt: new Date(Date.now() - OTP_REQUEST_WINDOW_SECONDS * 1000) } },
  })
  if (recent >= OTP_MAX_REQUESTS_PER_WINDOW) {
    throw new HttpError("Too many codes requested. Please try again in a few minutes.", 429)
  }

  // Only one active code per email+purpose at a time: retire older unused ones
  // (marked used, not deleted, so they still count towards the cap above).
  await prisma.emailOtp.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: new Date() } })

  const code = generateOtpCode()
  await prisma.emailOtp.create({
    data: {
      email,
      purpose,
      codeHash: sha256Hex(code),
      expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
    },
  })
  return code
}

export async function verifyEmailOtp(
  email: string,
  purpose: OtpPurpose,
  code: string
): Promise<boolean> {
  const record = await prisma.emailOtp.findFirst({
    where: { email, purpose, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  })
  if (!record) return false

  // Take an attempt *before* looking at the guess. "Add one if still under the
  // limit" is a single database statement, so however many guesses arrive at
  // once, only OTP_MAX_ATTEMPTS of them ever get compared. (Reading the counter
  // first and bumping it afterwards let a burst of parallel guesses all pass.)
  const attempt = await prisma.emailOtp.updateMany({
    where: { id: record.id, usedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  })
  if (attempt.count === 0) return false

  if (record.codeHash !== sha256Hex(code)) return false

  // Single use: only one of two simultaneous correct entries can claim the code.
  const claimed = await prisma.emailOtp.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  return claimed.count === 1
}
