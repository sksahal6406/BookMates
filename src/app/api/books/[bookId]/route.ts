import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth/session"
import { getNearbyBookById } from "@/lib/api/books"

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
})

export async function GET(request: NextRequest, ctx: RouteContext<"/api/books/[bookId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookId } = await ctx.params
    // The viewer's position is needed to report distance; it is never stored
    // on the book, only used for this response.
    const { lat, lng } = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams))

    const book = await getNearbyBookById(bookId, { latitude: lat, longitude: lng })
    if (!book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 })
    }

    return NextResponse.json({ book })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Book detail error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
