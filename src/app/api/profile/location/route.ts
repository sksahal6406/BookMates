import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { getSessionUser } from "@/lib/auth/session"
import { toPublicUser } from "@/lib/auth/serialize"
import { updateLocationSchema } from "@/lib/discover/params"
import { logEvent } from "@/lib/events/log"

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

    // Never log the exact coordinates — only the coarse label the user
    // already sees themselves (see src/lib/geo/fuzz.ts for why).
    await logEvent(prisma, {
      actorId: session.id,
      entityType: "user",
      entityId: session.id,
      action: "profile.location_updated",
      metadata: { areaLabel: areaLabel ?? null },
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
