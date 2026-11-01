import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { deleteWork, updateWork, uploadWorkCover } from "@/lib/api/authors"
import { workUpdateSchema } from "@/lib/authors/schema"

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/authors/me/works/[workId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { workId } = await ctx.params
    const formData = await request.formData()

    const raw: Record<string, unknown> = {}
    for (const field of ["type", "title", "description", "year", "externalUrl"] as const) {
      const value = formData.get(field)
      if (value !== null && value !== "") raw[field] = value
    }
    const parsed = workUpdateSchema.parse(raw)

    const coverFile = formData.get("cover")
    const cover = coverFile instanceof File && coverFile.size > 0 ? await uploadWorkCover(coverFile) : undefined

    const work = await updateWork(workId, { ...parsed, cover })
    return NextResponse.json({ work })
  } catch (error) {
    return handleApiError(error, "Update work error")
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/authors/me/works/[workId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { workId } = await ctx.params
    await deleteWork(workId)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error, "Delete work error")
  }
}
