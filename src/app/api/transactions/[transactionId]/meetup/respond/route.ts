import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getTransactionById, respondToMeetup } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { meetupResponseSchema } from "@/lib/transactions/schema"
import { sendMeetupRespondedEmail } from "@/lib/notifications/transactions"

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/meetup/respond">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const { action } = meetupResponseSchema.parse(await request.json())
    await respondToMeetup(transactionId, session.id, action)
    const transaction = await getTransactionById(transactionId)

    if (transaction) {
      const isOwner = session.id === transaction.ownerId
      const responder = isOwner ? transaction.owner : transaction.borrower
      const proposer = isOwner ? transaction.borrower : transaction.owner
      await sendMeetupRespondedEmail(
        proposer.email,
        transaction.book.title,
        responder.name ?? responder.email,
        action === "accept",
        isOwner ? "borrower" : "owner"
      ).catch((err) => console.error("Failed to send meetup response email:", err))
    }

    return NextResponse.json({ transaction: transaction ? toPublicTransaction(transaction) : null })
  } catch (error) {
    return handleApiError(error, "Respond to meetup error")
  }
}
