import { z } from "zod"
import { DEFAULT_RADIUS, RADIUS_OPTIONS, type RadiusMeters } from "@/lib/geo/constants"
import type { DiscoverFilters } from "./types"

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v)

/**
 * Query params for GET /api/books/nearby. The radius is restricted to the
 * values the UI offers — a client must not be able to ask for a 500km sweep
 * of every book in the database.
 */
export const nearbyBooksQuerySchema = z.object({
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
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(60).default(24)),
  offset: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).default(0)),
})

export type NearbyBooksQuery = z.output<typeof nearbyBooksQuerySchema>

/** Builds the query string the client sends. Mirrors the schema above. */
export function buildNearbyQuery(input: {
  latitude: number
  longitude: number
  radius: RadiusMeters
  filters?: DiscoverFilters
}): string {
  const params = new URLSearchParams({
    lat: String(input.latitude),
    lng: String(input.longitude),
    radius: String(input.radius),
  })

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
