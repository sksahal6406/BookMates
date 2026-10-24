import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { cancelBorrowRequest, getTransactionById } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { cancelSchema } from "@/lib/transactions/schema"
import { sendLoanCancelledEmail } from "@/lib/notifications/transactions"

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/cancel">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    // The body is optional: a plain borrower withdrawal sends nothing.
    const body = await request.json().catch(() => ({}))
    const { reason } = cancelSchema.parse(body)
    await cancelBorrowRequest(transactionId, session.id, reason ?? null)
    const transaction = await getTransactionById(transactionId)

    if (transaction && transaction.status === "cancelled") {
      const isOwner = session.id === transaction.ownerId
      const canceller = isOwner ? transaction.owner : transaction.borrower
      const other = isOwner ? transaction.borrower : transaction.owner
      await sendLoanCancelledEmail(
        other.email,
        transaction.book.title,
        canceller.name ?? canceller.email,
        reason ?? null,
        isOwner ? "borrower" : "owner"
      ).catch((err) => console.error("Failed to send cancellation email:", err))
    }
    return NextResponse.json({ transaction: transaction ? toPublicTransaction(transaction) : null })
  } catch (error) {
    return handleApiError(error, "Cancel borrow request error")
  }
}
