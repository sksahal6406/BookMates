'use client'

import { useQuery } from '@tanstack/react-query'
import type { MapBounds, PublicBookAreasResponse, PublicBooksResponse } from './types'

/**
 * Snap a viewport outwards to a coarse grid, so nudging the map a few metres
 * reuses the cached request instead of firing a new one. Mirrors the private
 * `snapBounds` in src/lib/discover/use-nearby-books.ts.
 */
function snapBounds(bounds: MapBounds): MapBounds {
  const step = 100
  return {
    west: Math.floor(bounds.west * step) / step,
    south: Math.floor(bounds.south * step) / step,
    east: Math.ceil(bounds.east * step) / step,
    north: Math.ceil(bounds.north * step) / step,
  }
}

/**
 * Two mutually exclusive modes: an `area` filter returns every available
 * book in that area regardless of the map's current viewport (and ignores
 * `bounds` entirely), while no `area` tracks the live viewport instead — see
 * src/components/public-books/FindBooksClient.tsx for how the two are
 * switched between.
 */
export function usePublicBooks(bounds: MapBounds | null, area?: string) {
  const snapped = bounds ? snapBounds(bounds) : null

  return useQuery({
    queryKey: ['public-books', area ?? null, area ? null : snapped] as const,
    enabled: area !== undefined || snapped !== null,
    placeholderData: (previous) => previous,
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<PublicBooksResponse> => {
      const params = new URLSearchParams()
      if (area) {
        params.set('area', area)
      } else if (snapped) {
        params.set('west', String(snapped.west))
        params.set('south', String(snapped.south))
        params.set('east', String(snapped.east))
        params.set('north', String(snapped.north))
      }

      const res = await fetch(`/api/books/public?${params}`, { signal })
      if (!res.ok) throw new Error('Could not load books')
      return res.json()
    },
  })
}

export function usePublicBookAreas(initialAreas?: string[]) {
  return useQuery({
    queryKey: ['public-book-areas'] as const,
    initialData: initialAreas ? { areas: initialAreas } : undefined,
    queryFn: async (): Promise<PublicBookAreasResponse> => {
      const res = await fetch('/api/books/public/areas')
      if (!res.ok) throw new Error('Could not load areas')
      return res.json()
    },
  })
}
