import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getPublicBooks } from "@/lib/api/public-books"
import { MAX_VIEWPORT_SPAN_DEGREES } from "@/lib/discover/params"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v)

const querySchema = z
  .object({
    west: z.preprocess(emptyToUndefined, z.coerce.number().min(-180).max(180).optional()),
    south: z.preprocess(emptyToUndefined, z.coerce.number().min(-90).max(90).optional()),
    east: z.preprocess(emptyToUndefined, z.coerce.number().min(-180).max(180).optional()),
    north: z.preprocess(emptyToUndefined, z.coerce.number().min(-90).max(90).optional()),
    area: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  })
  .refine(
    (q) => {
      const hasBounds = [q.west, q.south, q.east, q.north].every((v) => v !== undefined)
      return hasBounds || Boolean(q.area)
    },
    { message: "Provide either a map viewport (west/south/east/north) or an area" }
  )
  .refine(
    (q) =>
      q.west === undefined ||
      (q.east! - q.west <= MAX_VIEWPORT_SPAN_DEGREES && q.north! - q.south! <= MAX_VIEWPORT_SPAN_DEGREES),
    { message: "That map area is too large — zoom in" }
  )

export async function GET(request: NextRequest) {
  try {
    // No session exists here by design — this is the one page anyone, signed
    // in or not, can load — so the abuse guard is per-IP, not per-user.
    await rateLimit("public-books", clientIp(request), 60, 60)

    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams))

    const books = await getPublicBooks({
      bounds:
        query.west !== undefined
          ? { west: query.west, south: query.south!, east: query.east!, north: query.north! }
          : undefined,
      area: query.area,
    })

    return NextResponse.json({ books })
  } catch (error) {
    return handleApiError(error, "Public books error")
  }
}
