import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { createAuthorApplication } from "@/lib/api/authors"
import { authorApplicationSchema } from "@/lib/authors/schema"

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const parsed = authorApplicationSchema.parse(body)

    const author = await createAuthorApplication(parsed)
    return NextResponse.json({ author }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Create author application error")
  }
}
