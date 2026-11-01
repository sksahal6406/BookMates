import { NextResponse, type NextRequest } from "next/server"
import { getPublicBookAreas } from "@/lib/api/public-books"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"

export async function GET(request: NextRequest) {
  try {
    await rateLimit("public-book-areas", clientIp(request), 60, 60)
    const areas = await getPublicBookAreas()
    return NextResponse.json({ areas })
  } catch (error) {
    return handleApiError(error, "Public book areas error")
  }
}
