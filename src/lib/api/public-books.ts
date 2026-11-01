// Server-only data layer for the public, no-login "Find a book" map. Do not
// import this from client components — see src/lib/public-books/types.ts for
// the client-safe DTO this returns.
//
// Unlike src/lib/api/books.ts's getNearbyBooks, there is no viewerId and no
// session check anywhere in this file by design: every function here must
// stay safe to call for a completely anonymous visitor. toPublicBookPin is
// the one place the DB row becomes the public DTO, and it never includes
// owner info or true coordinates.

import { prisma } from "@/lib/prisma/client"
import { fuzzLocation, FUZZ_MAX_SHIFT_METERS } from "@/lib/geo/fuzz"
import { METERS_PER_DEG_LAT, degreesPerMeterLongitude } from "@/lib/geo/constants"
import type { MapBounds, PublicBookPin } from "@/lib/public-books/types"
import type { Book, Prisma } from "@prisma/client"

/** Mirrors MAX_CANDIDATE_ROWS in src/lib/api/books.ts — same rationale. */
const MAX_CANDIDATE_ROWS = 500

function toPublicBookPin(book: Book): PublicBookPin {
  const pin = fuzzLocation({ latitude: book.latitude, longitude: book.longitude })
  return {
    id: book.id,
    title: book.title,
    genre: book.genre,
    language: book.language,
    condition: book.condition,
    depositPoints: book.depositPoints,
    areaLabel: book.areaLabel,
    cover: book.photos[0] ?? null,
    latitude: pin.latitude,
    longitude: pin.longitude,
  }
}

export interface PublicBooksParams {
  /** Viewport mode — ignored when `area` is set (see src/lib/public-books/use-public-books.ts). */
  bounds?: MapBounds
  /** Area mode — returns every available book in this area, regardless of viewport. */
  area?: string
}

export async function getPublicBooks(params: PublicBooksParams): Promise<PublicBookPin[]> {
  const { bounds, area } = params

  // Same padding rationale as getNearbyBooks: the fuzzed pin can land up to
  // FUZZ_MAX_SHIFT_METERS outside a book's true position, so the box must be
  // padded by that much or a book snapping *into* view could be missed.
  const box = bounds
    ? {
        minLatitude: bounds.south - FUZZ_MAX_SHIFT_METERS / METERS_PER_DEG_LAT,
        maxLatitude: bounds.north + FUZZ_MAX_SHIFT_METERS / METERS_PER_DEG_LAT,
        minLongitude: bounds.west - FUZZ_MAX_SHIFT_METERS * degreesPerMeterLongitude(bounds.south),
        maxLongitude: bounds.east + FUZZ_MAX_SHIFT_METERS * degreesPerMeterLongitude(bounds.north),
      }
    : null

  const where: Prisma.BookWhereInput = {
    status: "available",
    ...(box
      ? {
          latitude: { gte: box.minLatitude, lte: box.maxLatitude },
          longitude: { gte: box.minLongitude, lte: box.maxLongitude },
        }
      : {}),
    ...(area ? { areaLabel: area } : {}),
  }

  const candidates = await prisma.book.findMany({ where, take: MAX_CANDIDATE_ROWS })

  const pins = candidates.map(toPublicBookPin)
  if (!bounds) return pins

  // The box above is a padded approximation; filter to the exact fuzzed
  // viewport the same way getNearbyBooks does for its radius circle.
  return pins.filter(
    (pin) =>
      pin.latitude >= bounds.south &&
      pin.latitude <= bounds.north &&
      pin.longitude >= bounds.west &&
      pin.longitude <= bounds.east
  )
}

/** Distinct areas among available books, for the directory's area filter. */
export async function getPublicBookAreas(): Promise<string[]> {
  const rows = await prisma.book.findMany({
    where: { status: "available", areaLabel: { not: null } },
    distinct: ["areaLabel"],
    select: { areaLabel: true },
    orderBy: { areaLabel: "asc" },
  })
  return rows.map((row) => row.areaLabel).filter((label): label is string => Boolean(label))
}
