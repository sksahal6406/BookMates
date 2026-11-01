import { NextResponse, type NextRequest } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { requireAdmin } from "@/lib/auth/admin"
import { getAuthorsForAdmin } from "@/lib/api/authors"
import type { AuthorStatus } from "@prisma/client"

const STATUSES: AuthorStatus[] = ["pending", "approved", "rejected", "unpublished"]

export async function GET(request: NextRequest) {
  try {
    await requireAdmin()

    const statusParam = request.nextUrl.searchParams.get("status")
    const status = STATUSES.includes(statusParam as AuthorStatus) ? (statusParam as AuthorStatus) : undefined

    const authors = await getAuthorsForAdmin({ status })
    return NextResponse.json({ authors })
  } catch (error) {
    return handleApiError(error, "Admin list authors error")
  }
}
