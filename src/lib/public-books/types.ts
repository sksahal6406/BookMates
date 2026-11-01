// Public shapes for the no-login "Find a book" map. Client-safe — no Prisma
// or server-only imports — mirrors src/lib/discover/types.ts's role for
// Discover. Deliberately has NO owner field of any kind: every field here is
// safe to show to an anonymous visitor.

import type { BookCondition } from "@prisma/client"

export type { MapBounds } from "@/lib/discover/types"

/**
 * A book pin on the public map. `latitude`/`longitude` are the same snapped
 * grid pin Discover uses (src/lib/geo/fuzz.ts) — never the owner's true
 * location, and there is no owner/rating info here at all, unlike
 * `NearbyBook`.
 */
export interface PublicBookPin {
  id: string
  title: string
  genre: string[]
  language: string
  condition: BookCondition
  depositPoints: number
  areaLabel: string | null
  cover: string | null
  latitude: number
  longitude: number
}

export interface PublicBooksResponse {
  books: PublicBookPin[]
}

export interface PublicBookAreasResponse {
  areas: string[]
}
