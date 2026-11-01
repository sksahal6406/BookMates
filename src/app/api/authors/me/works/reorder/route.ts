import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { reorderWorks } from "@/lib/api/authors"
import { reorderWorksSchema } from "@/lib/authors/schema"

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { orderedIds } = reorderWorksSchema.parse(body)

    await reorderWorks(orderedIds)
    return NextResponse.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Reorder works error")
  }
}
