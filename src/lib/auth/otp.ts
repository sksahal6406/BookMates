import { randomInt } from "crypto"
import { prisma } from "@/lib/prisma/client"
import type { OtpPurpose } from "@prisma/client"
import { sha256Hex } from "./crypto"
import { OTP_TTL_SECONDS, OTP_MAX_ATTEMPTS } from "./constants"

function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0")
}

export async function createEmailOtp(email: string, purpose: OtpPurpose): Promise<string> {
  // Only one active code per email+purpose at a time.
  await prisma.emailOtp.deleteMany({ where: { email, purpose, usedAt: null } })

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
    where: { email, purpose, usedAt: null },
    orderBy: { createdAt: "desc" },
  })

  if (!record || record.expiresAt < new Date() || record.attempts >= OTP_MAX_ATTEMPTS) {
    return false
  }

  if (record.codeHash !== sha256Hex(code)) {
    await prisma.emailOtp.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } })
    return false
  }

  await prisma.emailOtp.update({ where: { id: record.id }, data: { usedAt: new Date() } })
  return true
}
