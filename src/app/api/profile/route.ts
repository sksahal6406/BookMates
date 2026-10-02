import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import type { Prisma } from "@prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { toPublicUser } from "@/lib/auth/serialize"
import { updateCurrentUserProfile, uploadAvatar } from "@/lib/api/profile"

const profileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  bio: z.string().trim().max(500).optional(),
})

/** Updates name/bio/avatar for the signed-in user. Location has its own route (`/api/profile/location`). */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const name = formData.get("name")
    const bio = formData.get("bio")
    const avatar = formData.get("avatar")
    const removeAvatar = formData.get("removeAvatar") === "true"

    const parsed = profileSchema.parse({
      name: name === null ? undefined : String(name),
      bio: bio === null ? undefined : String(bio),
    })

    const updates: Prisma.UserProfileUncheckedUpdateInput = {}
    if (parsed.name !== undefined) updates.name = parsed.name
    // An empty bio textarea means "clear it", not "leave unchanged".
    if (bio !== null) updates.bio = parsed.bio || null

    if (avatar instanceof File && avatar.size > 0) {
      updates.avatarUrl = await uploadAvatar(avatar)
    } else if (removeAvatar) {
      updates.avatarUrl = null
    }

    const profile = await updateCurrentUserProfile(updates)
    return NextResponse.json({ user: toPublicUser(profile) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Update profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
