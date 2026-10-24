'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { RadiusMeters } from '@/lib/geo/constants'
import { distanceKm, type LatLng } from '@/lib/geo/distance'
import { buildNearbyQuery } from './params'
import type { DiscoverFilters, MapBounds, NearbyBook, NearbyBooksResponse } from './types'

export function nearbyBooksKey(
  location: LatLng | null,
  radius: RadiusMeters,
  filters: DiscoverFilters
) {
  return [
    'nearby-books',
    // Round the viewer position in the key so tiny GPS drift doesn't
    // invalidate the cache on every reading.
    location ? Number(location.latitude.toFixed(3)) : null,
    location ? Number(location.longitude.toFixed(3)) : null,
    radius,
    filters,
  ] as const
}

export function useNearbyBooks(
  location: LatLng | null,
  radius: RadiusMeters,
  filters: DiscoverFilters
) {
  return useQuery({
    queryKey: nearbyBooksKey(location, radius, filters),
    enabled: location !== null,
    // Keep the previous radius on screen while the new one loads, so the grid
    // doesn't flash empty when someone taps 3km → 5km.
    placeholderData: (previous) => previous,
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<NearbyBooksResponse> => {
      const query = buildNearbyQuery({
        latitude: location!.latitude,
        longitude: location!.longitude,
        radius,
        filters,
      })

      const res = await fetch(`/api/books/nearby?${query}`, { credentials: 'include', signal })
      if (!res.ok) throw new Error('Could not load books near you')
      return res.json()
    },
  })
}

/** Most pins one viewport request returns — the API's per-request ceiling. */
const MAP_PAGE_SIZE = 200

/**
 * Snap a viewport outwards to a ~1km grid, so nudging the map a few metres
 * reuses the cached request instead of firing a new one.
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

/** True when all four corners — hence the whole rectangle — are inside the circle. */
function viewportInsideRadius(viewport: MapBounds, center: LatLng, radius: RadiusMeters): boolean {
  const corners: LatLng[] = [
    { latitude: viewport.north, longitude: viewport.west },
    { latitude: viewport.north, longitude: viewport.east },
    { latitude: viewport.south, longitude: viewport.west },
    { latitude: viewport.south, longitude: viewport.east },
  ]
  return corners.every((corner) => distanceKm(center, corner) * 1000 <= radius)
}

/**
 * What a map result depends on. Radius is deliberately absent: these pins
 * aren't limited by it, so changing the radius must not throw away loaded ones.
 */
function mapScopeKey(location: LatLng | null, filters: DiscoverFilters) {
  return [
    location ? Number(location.latitude.toFixed(3)) : null,
    location ? Number(location.longitude.toFixed(3)) : null,
    filters,
  ] as const
}

interface MapBooksState {
  scope: string
  source: NearbyBooksResponse | null
  books: Map<string, NearbyBook>
}

/**
 * Extra map pins for when the user pans past their search circle. While the
 * visible area is still entirely inside the circle this does nothing — the
 * normal nearby query already covers it. Once the view reaches outside, it
 * fetches only the books in the visible rectangle (never the whole table) and
 * accumulates them as the user pans, so places already seen stay on the map.
 * Starts over when location or filters change.
 */
export function useMapBooks(
  location: LatLng | null,
  radius: RadiusMeters,
  filters: DiscoverFilters,
  viewport: MapBounds | null,
  enabled: boolean
): NearbyBook[] {
  const needsFetch =
    enabled && location !== null && viewport !== null && !viewportInsideRadius(viewport, location, radius)
  const bounds = viewport ? snapBounds(viewport) : null

  const query = useQuery({
    queryKey: ['nearby-books-map', mapScopeKey(location, filters), bounds] as const,
    enabled: needsFetch,
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<NearbyBooksResponse> => {
      const queryString = buildNearbyQuery({
        latitude: location!.latitude,
        longitude: location!.longitude,
        radius,
        filters,
        bounds: bounds!,
        limit: MAP_PAGE_SIZE,
      })

      const res = await fetch(`/api/books/nearby?${queryString}`, { credentials: 'include', signal })
      if (!res.ok) throw new Error('Could not load books for this part of the map')
      return res.json()
    },
  })

  const scope = JSON.stringify([enabled, mapScopeKey(location, filters)])
  const [state, setState] = useState<MapBooksState>({ scope, source: null, books: new Map() })

  // Derived during render (React's "adjust state when a value changes"
  // pattern) rather than in an effect, which would paint stale pins first.
  let current = state
  if (state.scope !== scope) {
    current = { scope, source: null, books: new Map() }
    setState(current)
  }
  if (query.data && current.source !== query.data) {
    const books = new Map(current.books)
    for (const book of query.data.books) books.set(book.id, book)
    current = { scope, source: query.data, books }
    setState(current)
  }

  return [...current.books.values()]
}
