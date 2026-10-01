import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth/session"
import { getNearbyBooks } from "@/lib/api/books"
import { nearbyBooksQuerySchema } from "@/lib/discover/params"
import type { NearbyBooksResponse } from "@/lib/discover/types"

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const query = nearbyBooksQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    )

    const { books, hasMore } = await getNearbyBooks({
      viewerId: session.id,
      latitude: query.lat,
      longitude: query.lng,
      radiusMeters: query.radius,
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
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Nearby books error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
