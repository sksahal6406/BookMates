import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { cancelBorrowRequest, getTransactionById } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"

export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/cancel">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    await cancelBorrowRequest(transactionId, session.id)
    const transaction = await getTransactionById(transactionId)
    return NextResponse.json({ transaction: transaction ? toPublicTransaction(transaction) : null })
  } catch (error) {
    return handleApiError(error, "Cancel borrow request error")
  }
}
