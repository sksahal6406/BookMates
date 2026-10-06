import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { replyToReview } from "@/lib/api/reviews"
import { handleApiError } from "@/lib/api/http-error"
import { ownerReplySchema } from "@/lib/transactions/schema"

/** Owner-only: one public reply to a review of their book. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/reviews/[reviewId]/reply">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { reviewId } = await ctx.params
    const { reply } = ownerReplySchema.parse(await request.json())
    const review = await replyToReview(reviewId, session.id, reply)

    return NextResponse.json({ review })
  } catch (error) {
    return handleApiError(error, "Reply to review error")
  }
}
