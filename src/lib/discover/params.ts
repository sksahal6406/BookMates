import { z } from "zod"
import { DEFAULT_RADIUS, RADIUS_OPTIONS, type RadiusMeters } from "@/lib/geo/constants"
import type { DiscoverFilters, MapBounds } from "./types"

/** Widest/tallest map viewport the API will answer for (~550km). */
export const MAX_VIEWPORT_SPAN_DEGREES = 5

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v)
const optionalCoord = (min: number, max: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().min(min).max(max).optional())

/**
 * Query params for GET /api/books/nearby. The radius is restricted to the
 * values the UI offers — a client must not be able to ask for a 500km sweep
 * of every book in the database. A map viewport (west/south/east/north) skips
 * the radius, so its size is capped instead.
 */
export const nearbyBooksQuerySchema = z
  .object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .refine((v): v is RadiusMeters => RADIUS_OPTIONS.includes(v as RadiusMeters), {
        message: `radius must be one of ${RADIUS_OPTIONS.join(", ")}`,
      })
      .default(DEFAULT_RADIUS)
  ),
  genre: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
  language: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
  condition: z.preprocess(
    emptyToUndefined,
    z.enum(["new", "like_new", "good", "fair"]).optional()
  ),
  minDeposit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).optional()),
  maxDeposit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  west: optionalCoord(-180, 180),
  south: optionalCoord(-90, 90),
  east: optionalCoord(-180, 180),
  north: optionalCoord(-90, 90),
  // The map asks for a whole viewport's pins at once; the list stays at 24.
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(200).default(24)),
  offset: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).default(0)),
  })
  .refine(
    (q) => {
      const set = [q.west, q.south, q.east, q.north].filter((v) => v !== undefined).length
      return set === 0 || set === 4
    },
    { message: "west, south, east and north must be provided together" }
  )
  .refine(
    (q) =>
      q.west === undefined ||
      (q.east! - q.west <= MAX_VIEWPORT_SPAN_DEGREES && q.north! - q.south! <= MAX_VIEWPORT_SPAN_DEGREES),
    { message: "That map area is too large — zoom in" }
  )

export type NearbyBooksQuery = z.output<typeof nearbyBooksQuerySchema>

/** Builds the query string the client sends. Mirrors the schema above. */
export function buildNearbyQuery(input: {
  latitude: number
  longitude: number
  radius: RadiusMeters
  filters?: DiscoverFilters
  bounds?: MapBounds
  limit?: number
}): string {
  const params = new URLSearchParams({
    lat: String(input.latitude),
    lng: String(input.longitude),
    radius: String(input.radius),
  })

  if (input.bounds) {
    params.set("west", String(input.bounds.west))
    params.set("south", String(input.bounds.south))
    params.set("east", String(input.bounds.east))
    params.set("north", String(input.bounds.north))
  }
  if (input.limit !== undefined) params.set("limit", String(input.limit))

  for (const [key, value] of Object.entries(input.filters ?? {})) {
    if (value !== undefined && value !== "") params.set(key, String(value))
  }

  return params.toString()
}

export const updateLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  areaLabel: z.string().trim().max(120).optional(),
})
