import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { createHandoffCode, getHandoffCodeMeta } from "@/lib/api/handoff"
import { handleApiError } from "@/lib/api/http-error"
import { handoffGenerateSchema } from "@/lib/transactions/schema"

/**
 * Owner-only: mints a handoff code to pass to the borrower. The plain code is
 * returned exactly once here and never again — only its hash is stored, so a
 * lost code means generating a new one (which invalidates this one).
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/handoff">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const { kind } = handoffGenerateSchema.parse(await request.json())
    const { code, expiresAt } = await createHandoffCode(transactionId, session.id, kind)

    return NextResponse.json({ kind, code, expiresAt })
  } catch (error) {
    return handleApiError(error, "Generate handoff code error")
  }
}

/** Both parties: non-secret state of the live codes (expiry, attempts left). */
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/transactions/[transactionId]/handoff">
) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { transactionId } = await ctx.params
    const codes = await getHandoffCodeMeta(transactionId, session.id)

    return NextResponse.json({ codes })
  } catch (error) {
    return handleApiError(error, "Handoff code status error")
  }
}
