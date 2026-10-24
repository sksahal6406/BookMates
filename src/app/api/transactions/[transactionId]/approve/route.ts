import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { approveBorrow, getTransactionById } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { sendBorrowApprovedEmail, sendRequestSupersededEmail } from "@/lib/notifications/transactions"

export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/approve">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const { superseded } = await approveBorrow(transactionId, session.id)
    const transaction = await getTransactionById(transactionId)

    if (transaction) {
      await sendBorrowApprovedEmail(transaction.borrower.email, transaction.book.title).catch((err) =>
        console.error("Failed to send borrow approved email:", err)
      )
    }

    for (const rival of superseded) {
      await sendRequestSupersededEmail(rival.borrower.email, rival.book.title).catch((err) =>
        console.error("Failed to send request superseded email:", err)
      )
    }

    return NextResponse.json({ transaction: transaction ? toPublicTransaction(transaction) : null })
  } catch (error) {
    return handleApiError(error, "Approve borrow error")
  }
}
