import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getTransactionById, proposeMeetup } from "@/lib/api/books"
import { handleApiError } from "@/lib/api/http-error"
import { toPublicTransaction } from "@/lib/auth/serialize"
import { meetupProposalSchema } from "@/lib/transactions/schema"
import { sendMeetupProposedEmail } from "@/lib/notifications/transactions"

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/meetup">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const input = meetupProposalSchema.parse(await request.json())
    await proposeMeetup(transactionId, session.id, input)
    const transaction = await getTransactionById(transactionId)

    if (transaction) {
      const isOwner = session.id === transaction.ownerId
      const proposer = isOwner ? transaction.owner : transaction.borrower
      const recipient = isOwner ? transaction.borrower : transaction.owner
      await sendMeetupProposedEmail(
        recipient.email,
        transaction.book.title,
        proposer.name ?? proposer.email,
        input.place,
        isOwner ? "borrower" : "owner"
      ).catch((err) => console.error("Failed to send meetup proposed email:", err))
    }

    return NextResponse.json({ transaction: transaction ? toPublicTransaction(transaction) : null })
  } catch (error) {
    return handleApiError(error, "Propose meetup error")
  }
}
