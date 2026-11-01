import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { sendAuthorContactMessage } from "@/lib/api/authors"
import { contactMessageSchema } from "@/lib/authors/schema"
import { rateLimit } from "@/lib/rate-limit"

/** Per reader, per day, across every author — keeps the relay from being used to spam. */
const CONTACT_LIMIT_PER_DAY = 10

export async function POST(request: NextRequest, ctx: RouteContext<"/api/authors/[authorId]/contact">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await rateLimit("author-contact", session.id, CONTACT_LIMIT_PER_DAY, 24 * 60 * 60)

    const { authorId } = await ctx.params
    const body = await request.json()
    const { workId, message } = contactMessageSchema.parse(body)

    await sendAuthorContactMessage(authorId, workId, message)
    return NextResponse.json({ message: "Message sent!" })
  } catch (error) {
    return handleApiError(error, "Author contact error")
  }
}
