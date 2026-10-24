import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getNearbyBooks } from "@/lib/api/books"
import { nearbyBooksQuerySchema } from "@/lib/discover/params"
import type { NearbyBooksResponse } from "@/lib/discover/types"
import { handleApiError } from "@/lib/api/http-error"
import { rateLimit } from "@/lib/rate-limit"

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Per-user, not per-IP: the session is already the trusted identity here,
    // and this is a search box someone could script keystroke-by-keystroke.
    await rateLimit("nearby-books", session.id, 60, 60)

    const query = nearbyBooksQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    )

    const { books, hasMore } = await getNearbyBooks({
      viewerId: session.id,
      latitude: query.lat,
      longitude: query.lng,
      radiusMeters: query.radius,
      bounds:
        query.west !== undefined &&
        query.south !== undefined &&
        query.east !== undefined &&
        query.north !== undefined
          ? { west: query.west, south: query.south, east: query.east, north: query.north }
          : undefined,
      genre: query.genre,
      language: query.language,
      condition: query.condition,
      minDeposit: query.minDeposit,
      maxDeposit: query.maxDeposit,
      q: query.q,
      limit: query.limit,
      offset: query.offset,
    })

    const body: NearbyBooksResponse = { books, radius: query.radius, hasMore }
    return NextResponse.json(body)
  } catch (error) {
    return handleApiError(error, "Nearby books error")
  }
}
