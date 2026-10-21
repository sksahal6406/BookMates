'use client'

import { useQuery } from '@tanstack/react-query'
import type { RadiusMeters } from '@/lib/geo/constants'
import type { LatLng } from '@/lib/geo/distance'
import { buildNearbyQuery } from './params'
import type { DiscoverFilters, NearbyBooksResponse } from './types'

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
