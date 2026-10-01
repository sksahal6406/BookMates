import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { toPublicUser } from "@/lib/auth/serialize"
import { updateLocationSchema } from "@/lib/discover/params"

/**
 * Stores the user's own location so Discover works on the next visit without
 * re-prompting for geolocation. This is their *own* profile — the exact point
 * is kept server-side and only ever returned to them.
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { latitude, longitude, areaLabel } = updateLocationSchema.parse(await request.json())

    const profile = await prisma.userProfile.update({
      where: { id: session.id },
      data: {
        latitude,
        longitude,
        areaLabel: areaLabel ?? null,
        locationUpdatedAt: new Date(),
      },
    })

    return NextResponse.json({ user: toPublicUser(profile) })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Update location error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
