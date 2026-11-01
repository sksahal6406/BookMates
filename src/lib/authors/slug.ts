// Server-only: generates the public /authors/[slug] identifier. Mirrors
// src/lib/referral/code.ts's "generate, check, retry" shape. Do not import
// from client components.

import { randomInt } from "crypto"
import { prisma } from "@/lib/prisma/client"

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "") // strip diacritics
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "author"
  )
}

/** Generates a unique slug from a display name, appending a short random suffix on collision. */
export async function generateAuthorSlug(displayName: string): Promise<string> {
  const base = slugify(displayName)

  const existing = await prisma.author.findUnique({ where: { slug: base }, select: { id: true } })
  if (!existing) return base

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `${base}-${randomInt(1000, 9999)}`
    const clash = await prisma.author.findUnique({ where: { slug: candidate }, select: { id: true } })
    if (!clash) return candidate
  }
  throw new Error("Could not generate a unique author slug")
}
