import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getTransactionById, getUserTransactions, requestBorrow } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { createTransactionSchema, transactionRoleSchema } from "@/lib/transactions/schema"
import { sendBorrowRequestedEmail } from "@/lib/notifications/transactions"

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookId } = createTransactionSchema.parse(await request.json())
    const created = await requestBorrow(bookId)
    const transaction = await getTransactionById(created.id)

    if (transaction) {
      await sendBorrowRequestedEmail(
        transaction.owner.email,
        transaction.book.title,
        transaction.borrower.name ?? transaction.borrower.email
      ).catch((err) => console.error("Failed to send borrow request email:", err))
    }

    return NextResponse.json(
      { transaction: transaction ? toPublicTransaction(transaction) : created },
      { status: 201 }
    )
  } catch (error) {
    return handleApiError(error, "Create transaction error")
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { role } = transactionRoleSchema.parse(Object.fromEntries(request.nextUrl.searchParams))
    const transactions = await getUserTransactions(session.id, role === "borrower")
    return NextResponse.json({ transactions: transactions.map(toPublicTransaction) })
  } catch (error) {
    return handleApiError(error, "List transactions error")
  }
}
