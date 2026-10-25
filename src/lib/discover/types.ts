// Public shapes for the Discover feature. Client-safe — no Prisma or
// server-only imports here, so client components can share these types.

import type { BookCondition } from "@prisma/client"
import type { RadiusMeters } from "@/lib/geo/constants"

/** The owner summary a borrower is allowed to see before requesting a book. */
export interface NearbyBookOwner {
  id: string
  name: string | null
  avatarUrl: string | null
  ratingAvg: number | null
  ratingCount: number
  isVerified: boolean
}

/**
 * A book as returned to another user. `latitude`/`longitude` are the snapped
 * grid pin, never the owner's true location — see src/lib/geo/fuzz.ts.
 */
export interface NearbyBook {
  id: string
  title: string
  author: string
  genre: string[]
  language: string
  condition: BookCondition
  description: string | null
  photos: string[]
  depositPoints: number
  maxBorrowDays: number
  areaLabel: string | null
  latitude: number
  longitude: number
  distanceKm: number
  /** Average of the book's visible reviews; null until the first one lands. */
  ratingAvg: number | null
  ratingCount: number
  owner: NearbyBookOwner
}

export interface NearbyBooksResponse {
  books: NearbyBook[]
  radius: RadiusMeters
  /** True when more books exist beyond the returned page. */
  hasMore: boolean
}

/** A map viewport, in degrees. */
export interface MapBounds {
  west: number
  south: number
  east: number
  north: number
}

export interface DiscoverFilters {
  genre?: string
  language?: string
  condition?: BookCondition
  minDeposit?: number
  maxDeposit?: number
  q?: string
}

export const CONDITION_LABELS: Record<BookCondition, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
}
