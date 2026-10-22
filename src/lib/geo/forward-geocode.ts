import type { LatLng } from './distance'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

export interface PlaceResult {
  label: string
  latitude: number
  longitude: number
}

/**
 * Turns a free-text query into candidate places via Mapbox's Geocoding API —
 * the text-search counterpart to reverse-geocode.ts's coords->label lookup.
 * Never throws: a failed/empty search just means no suggestions, not a
 * broken picker.
 */
export async function searchPlaces(query: string, proximity?: LatLng): Promise<PlaceResult[]> {
  const trimmed = query.trim()
  if (!MAPBOX_TOKEN || trimmed.length < 3) return []

  try {
    const params = new URLSearchParams({
      types: 'neighborhood,locality,place,address,poi',
      limit: '5',
      access_token: MAPBOX_TOKEN,
    })
    if (proximity) {
      params.set('proximity', `${proximity.longitude},${proximity.latitude}`)
    }
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json?${params}`
    )
    if (!res.ok) return []

    const data = await res.json()
    const features = Array.isArray(data.features) ? data.features : []
    return features
      .filter((f: { center?: unknown; place_name?: unknown }) => Array.isArray(f.center) && typeof f.place_name === 'string')
      .map((f: { center: [number, number]; place_name: string }) => ({
        label: f.place_name,
        longitude: f.center[0],
        latitude: f.center[1],
      }))
  } catch {
    return []
  }
}
