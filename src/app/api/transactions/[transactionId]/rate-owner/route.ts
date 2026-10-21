import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { rateOwner } from "@/lib/api/owner-ratings"
import { handleApiError } from "@/lib/api/http-error"
import { ownerRatingSchema } from "@/lib/transactions/schema"

/** Borrower-only: rates the book's owner once, after the loan has been returned. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/transactions/[transactionId]/rate-owner">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const input = ownerRatingSchema.parse(await request.json())
    await rateOwner(transactionId, session.id, input)

    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Rate owner error")
  }
}
