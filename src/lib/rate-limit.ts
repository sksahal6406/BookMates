// Server-only: a small fixed-window rate limiter backed by Postgres, so the
// tally is shared by every serverless instance (an in-memory counter would not
// be). Do not import this from client components.
//
// Each call adds one to the tally for (name, key, current time slice). Time is
// cut into slices of `windowSeconds`; a new slice means a new row at zero, so
// the limit resets by itself. The "add one, or create at one" is a single
// atomic upsert, so simultaneous requests can't undercount.

import { prisma } from "@/lib/prisma/client"
import { HttpError } from "@/lib/api/http-error"

/** Longest key we store — keeps an attacker-supplied email/header from bloating rows. */
const MAX_KEY_LENGTH = 200

/** Roughly one call in this many also deletes expired rows. */
const SWEEP_ONE_IN = 100

/**
 * Best-effort caller address. Behind Vercel, `x-forwarded-for` is set by the
 * platform, so its first entry is the real client. If you ever self-host
 * without a trusted proxy in front, a client can forge this header — then
 * don't rely on the per-IP limits.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown"
}

/**
 * Counts this call and throws a 429 `HttpError` once `key` has made more than
 * `limit` calls to `name` in the current `windowSeconds` window.
 */
export async function rateLimit(
  name: string,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<void> {
  const windowMs = windowSeconds * 1000
  const slice = Math.floor(Date.now() / windowMs)
  const id = `${name}:${key.slice(0, MAX_KEY_LENGTH)}:${slice}`
  const sliceEndsAt = (slice + 1) * windowMs

  const row = await prisma.rateLimit.upsert({
    where: { id },
    create: { id, count: 1, expiresAt: new Date(sliceEndsAt) },
    update: { count: { increment: 1 } },
  })

  if (row.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((sliceEndsAt - Date.now()) / 1000))
    throw new HttpError("Too many requests. Please try again later.", 429, retryAfter)
  }

  if (Math.random() * SWEEP_ONE_IN < 1) {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } })
  }
}
