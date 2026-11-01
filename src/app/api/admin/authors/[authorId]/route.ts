import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { handleApiError } from "@/lib/api/http-error"
import { requireAdmin } from "@/lib/auth/admin"
import { adminUpdateAuthorProfile, setAuthorStatus } from "@/lib/api/authors"
import { authorUpdateSchema } from "@/lib/authors/schema"

const patchSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "unpublished"]).optional(),
  rejectionReason: z.string().trim().max(500).optional(),
  profile: authorUpdateSchema.optional(),
})

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/authors/[authorId]">) {
  try {
    await requireAdmin()

    const { authorId } = await ctx.params
    const body = await request.json()
    const { status, rejectionReason, profile } = patchSchema.parse(body)

    if (profile) {
      await adminUpdateAuthorProfile(authorId, profile)
    }
    const author = status
      ? await setAuthorStatus(authorId, status, rejectionReason)
      : await adminUpdateAuthorProfile(authorId, {})

    return NextResponse.json({ author })
  } catch (error) {
    return handleApiError(error, "Admin update author error")
  }
}
