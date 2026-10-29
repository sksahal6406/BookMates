import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { getAuthorByUserId, updateOwnAuthorProfile, uploadAuthorPhoto } from "@/lib/api/authors"
import { authorUpdateSchema } from "@/lib/authors/schema"

export async function GET() {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const author = await getAuthorByUserId(session.id)
    return NextResponse.json({ author })
  } catch (error) {
    console.error("Get own author profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()

    const raw: Record<string, unknown> = {}
    const displayName = formData.get("displayName")
    if (displayName !== null && displayName !== "") raw.displayName = displayName
    const bio = formData.get("bio")
    if (bio !== null) raw.bio = bio
    const area = formData.get("area")
    if (area !== null) raw.area = area
    const languages = formData.getAll("languages")
    if (languages.length > 0) raw.languages = languages
    const genres = formData.getAll("genres")
    if (genres.length > 0) raw.genres = genres
    const linksRaw = formData.get("links")
    if (linksRaw) raw.links = JSON.parse(String(linksRaw))

    const parsed = authorUpdateSchema.parse(raw)

    const photoFile = formData.get("photo")
    const photo =
      photoFile instanceof File && photoFile.size > 0 ? await uploadAuthorPhoto(photoFile) : undefined

    const author = await updateOwnAuthorProfile({ ...parsed, photo })
    return NextResponse.json({ author })
  } catch (error) {
    return handleApiError(error, "Update author profile error")
  }
}
