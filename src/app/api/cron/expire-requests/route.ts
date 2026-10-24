import { NextResponse, type NextRequest, after } from "next/server"
import { expireStaleRequests } from "@/lib/api/books"
import { sendRequestExpiredEmail } from "@/lib/notifications/transactions"

/**
 * Daily cron (see vercel.json) that auto-cancels-and-refunds any borrow
 * request the owner never responded to — see REQUEST_EXPIRY_DAYS.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET` automatically on cron
 * invocations when that env var is set, so this doubles as the auth check.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const expired = await expireStaleRequests()

  after(async () => {
    for (const transaction of expired) {
      await sendRequestExpiredEmail(transaction.borrower.email, transaction.book.title).catch((err) =>
        console.error("Failed to send request expired email:", err)
      )
    }
  })

  return NextResponse.json({ expired: expired.length })
}
