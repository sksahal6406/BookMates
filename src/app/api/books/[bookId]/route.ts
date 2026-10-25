import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth/session"
import { getBookById, getNearbyBookById, updateBook, deleteBook, uploadBookPhotos } from "@/lib/api/books"
import { bookUpdateFieldsSchema } from "@/lib/books/schema"
import { handleApiError, HttpError } from "@/lib/api/http-error"
import { MAX_BOOK_PHOTOS } from "@/lib/uploads/constants"

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
})

export async function GET(request: NextRequest, ctx: RouteContext<"/api/books/[bookId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookId } = await ctx.params
    // The viewer's position is needed to report distance; it is never stored
    // on the book, only used for this response.
    const { lat, lng } = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams))

    const book = await getNearbyBookById(bookId, { latitude: lat, longitude: lng })
    if (!book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 })
    }

    return NextResponse.json({ book })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Book detail error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

const SCALAR_FIELDS = [
  "title",
  "author",
  "language",
  "condition",
  "description",
  "depositPoints",
  "maxBorrowDays",
  "latitude",
  "longitude",
  "areaLabel",
] as const

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/books/[bookId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookId } = await ctx.params
    const existing = await getBookById(bookId)
    if (!existing) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 })
    }
    if (existing.ownerId !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const formData = await request.formData()

    const raw: Record<string, unknown> = {}
    for (const field of SCALAR_FIELDS) {
      const value = formData.get(field)
      if (value !== null && value !== "") raw[field] = value
    }

    const genre = formData.getAll("genre")
    if (genre.length > 0) raw.genre = genre

    const availabilityRaw = formData.get("availability")
    if (availabilityRaw) raw.availability = JSON.parse(String(availabilityRaw))

    const parsed = bookUpdateFieldsSchema.partial().parse(raw)

    const keptPhotos = JSON.parse(String(formData.get("existingPhotos") ?? "[]")) as string[]
    const newPhotoFiles = formData
      .getAll("photos")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)

    if (keptPhotos.length + newPhotoFiles.length > MAX_BOOK_PHOTOS) {
      throw new HttpError(`You can have at most ${MAX_BOOK_PHOTOS} photos on a book`, 400)
    }

    const newPhotos = newPhotoFiles.length > 0 ? await uploadBookPhotos(newPhotoFiles) : []

    const book = await updateBook(bookId, { ...parsed, photos: [...keptPhotos, ...newPhotos] })
    return NextResponse.json({ book })
  } catch (error) {
    return handleApiError(error, "Update book error")
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/books/[bookId]">) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookId } = await ctx.params
    const existing = await getBookById(bookId)
    if (!existing) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 })
    }
    if (existing.ownerId !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await deleteBook(bookId)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error("Delete book error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
