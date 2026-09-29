import { randomBytes } from "crypto"
import { prisma } from "@/lib/prisma/client"
import type { VerificationTokenType } from "@prisma/client"
import { sha256Hex } from "./crypto"
import {
  REFRESH_TOKEN_TTL_SECONDS,
} from "./constants"

function generateOpaqueToken(): string {
  return randomBytes(32).toString("base64url")
}

function hashToken(token: string): string {
  return sha256Hex(token)
}

export async function issueRefreshToken(userId: string): Promise<string> {
  const rawToken = generateOpaqueToken()
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    },
  })
  return rawToken
}

/**
 * Verifies and rotates a refresh token. If a revoked token is presented again,
 * that's a reuse signal (possible theft) — the entire session family for the
 * user is revoked and the attempt is rejected.
 */
export async function rotateRefreshToken(
  rawToken: string
): Promise<{ userId: string; email: string; newRawToken: string } | null> {
  const tokenHash = hashToken(rawToken)
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  })

  if (!existing) return null

  if (existing.revokedAt || existing.expiresAt < new Date()) {
    if (existing.revokedAt) {
      await revokeAllRefreshTokensForUser(existing.userId)
    }
    return null
  }

  const newRawToken = generateOpaqueToken()
  const newToken = await prisma.refreshToken.create({
    data: {
      userId: existing.userId,
      tokenHash: hashToken(newRawToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    },
  })

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date(), replacedByTokenId: newToken.id },
  })

  return { userId: existing.userId, email: existing.user.email, newRawToken }
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken)
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export async function revokeAllRefreshTokensForUser(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export async function createVerificationToken(
  userId: string,
  type: VerificationTokenType,
  ttlSeconds: number
): Promise<string> {
  const rawToken = generateOpaqueToken()
  await prisma.verificationToken.create({
    data: {
      userId,
      type,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    },
  })
  return rawToken
}

export async function consumeVerificationToken(
  rawToken: string,
  type: VerificationTokenType
): Promise<{ userId: string } | null> {
  const tokenHash = hashToken(rawToken)
  const record = await prisma.verificationToken.findUnique({ where: { tokenHash } })

  if (
    !record ||
    record.type !== type ||
    record.usedAt ||
    record.expiresAt < new Date()
  ) {
    return null
  }

  await prisma.verificationToken.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  })

  return { userId: record.userId }
}
