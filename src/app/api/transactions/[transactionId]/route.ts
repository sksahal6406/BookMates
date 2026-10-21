import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getTransactionById } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/transactions/[transactionId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const transaction = await getTransactionById(transactionId)
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }
    if (transaction.ownerId !== session.id && transaction.borrowerId !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json({ transaction: toPublicTransaction(transaction) })
  } catch (error) {
    return handleApiError(error, "Transaction detail error")
  }
}
