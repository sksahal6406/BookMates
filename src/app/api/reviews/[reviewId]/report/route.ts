import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { reportReview } from "@/lib/api/reviews"
import { handleApiError } from "@/lib/api/http-error"

/** Any signed-in reader except the reviewer. Repeat reports from one person count once. */
export async function POST(_request: NextRequest, ctx: RouteContext<"/api/reviews/[reviewId]/report">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { reviewId } = await ctx.params
    const result = await reportReview(reviewId, session.id)

    return NextResponse.json({ reported: true, ...result })
  } catch (error) {
    return handleApiError(error, "Report review error")
  }
}
