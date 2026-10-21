import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth/session"
import { getPointsHistory, getPointsSummary, POINTS_PAGE_SIZE } from "@/lib/api/points"
import { handleApiError } from "@/lib/api/http-error"

const querySchema = z.object({
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(POINTS_PAGE_SIZE),
})

/**
 * The session user's own balance and ledger. Always scoped to the caller —
 * there is no way to ask for someone else's history.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { cursor, limit } = querySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    )

    const [summary, history] = await Promise.all([
      getPointsSummary(session.id),
      getPointsHistory(session.id, { cursor, limit }),
    ])

    return NextResponse.json({ summary, ...history })
  } catch (error) {
    return handleApiError(error, "Points history error")
  }
}
