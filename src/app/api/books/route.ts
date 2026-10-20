import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { getSessionUser } from "@/lib/auth/session"
import { createBook, uploadBookPhotos } from "@/lib/api/books"
import { bookFieldsSchema } from "@/lib/books/schema"

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()

    const raw = {
      title: formData.get("title") ?? undefined,
      author: formData.get("author") ?? undefined,
      genre: formData.getAll("genre"),
      language: formData.get("language") ?? undefined,
      condition: formData.get("condition") ?? undefined,
      description: formData.get("description") || undefined,
      depositPoints: formData.get("depositPoints") ?? undefined,
      maxBorrowDays: formData.get("maxBorrowDays") || undefined,
      availability: JSON.parse(String(formData.get("availability") ?? "null")),
      latitude: formData.get("latitude") ?? undefined,
      longitude: formData.get("longitude") ?? undefined,
      areaLabel: formData.get("areaLabel") || undefined,
    }
    const parsed = bookFieldsSchema.parse(raw)

    const photoFiles = formData
      .getAll("photos")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    const photos = photoFiles.length > 0 ? await uploadBookPhotos(photoFiles) : []

    const book = await createBook({ ...parsed, photos })
    return NextResponse.json({ book }, { status: 201 })
  } catch (error) {
    // handleApiError also maps HttpError (e.g. a rejected upload) to its 4xx.
    return handleApiError(error, "Create book error")
  }
}
