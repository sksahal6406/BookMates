import { NextResponse, type NextRequest } from "next/server"
import { listBookReviews } from "@/lib/api/reviews"
import { handleApiError } from "@/lib/api/http-error"

/** Public: the visible reviews of a book, newest first. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/books/[bookId]/reviews">) {
  try {
    const { bookId } = await ctx.params
    const reviews = await listBookReviews(bookId)

    return NextResponse.json({ reviews })
  } catch (error) {
    return handleApiError(error, "List book reviews error")
  }
}
