import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getTransactionById } from "@/lib/api/books"
import { redeemHandoffCode } from "@/lib/api/handoff"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { handoffRedeemSchema } from "@/lib/transactions/schema"
import {
  sendPickupConfirmedEmail,
  sendReturnConfirmedEmail,
} from "@/lib/notifications/transactions"

/**
 * Borrower-only: enters the code the owner handed over. A `pickup` code starts
 * the loan; a `return` code closes it and settles the deposit.
 *
 * The transaction id comes from the URL, so the code is only ever checked
 * against this loan and this leg of it.
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/handoff/redeem">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const { kind, code } = handoffRedeemSchema.parse(await request.json())
    const { settlement } = await redeemHandoffCode(transactionId, session.id, kind, code)
    const transaction = await getTransactionById(transactionId)

    if (transaction) {
      const borrowerName = transaction.borrower.name ?? transaction.borrower.email
      const notify =
        kind === "pickup"
          ? sendPickupConfirmedEmail(
              transaction.owner.email,
              transaction.book.title,
              borrowerName,
              transaction.dueDate
            )
          : sendReturnConfirmedEmail(
              transaction.owner.email,
              transaction.book.title,
              borrowerName,
              settlement
            )
      await notify.catch((err) => console.error("Failed to send handoff email:", err))
    }

    return NextResponse.json({
      transaction: transaction ? toPublicTransaction(transaction) : null,
      settlement,
    })
  } catch (error) {
    return handleApiError(error, "Redeem handoff code error")
  }
}
