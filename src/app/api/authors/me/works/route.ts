import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { createWork, uploadWorkCover } from "@/lib/api/authors"
import { workSchema } from "@/lib/authors/schema"

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()

    const raw = {
      type: formData.get("type") ?? undefined,
      title: formData.get("title") ?? undefined,
      description: formData.get("description") || undefined,
      year: formData.get("year") || undefined,
      externalUrl: formData.get("externalUrl") ?? undefined,
    }
    const parsed = workSchema.parse(raw)

    const coverFile = formData.get("cover")
    const cover = coverFile instanceof File && coverFile.size > 0 ? await uploadWorkCover(coverFile) : undefined

    const work = await createWork({ ...parsed, cover })
    return NextResponse.json({ work }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Create work error")
  }
}
