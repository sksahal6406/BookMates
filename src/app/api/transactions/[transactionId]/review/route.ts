import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { createReview } from "@/lib/api/reviews"
import { handleApiError } from "@/lib/api/http-error"
import { reviewSchema } from "@/lib/transactions/schema"

/** Borrower-only: rates the book once, after the loan has been returned. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/transactions/[transactionId]/review">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const input = reviewSchema.parse(await request.json())
    const review = await createReview(transactionId, session.id, input)

    return NextResponse.json({ review }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Create review error")
  }
}
