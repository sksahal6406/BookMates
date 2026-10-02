import type { LatLng } from './distance'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

/** "Navrangpura, Ahmedabad, Gujarat, India" -> "Navrangpura, Ahmedabad" */
function shortenPlaceName(placeName: string): string {
  return placeName
    .split(',')
    .slice(0, 2)
    .map((part) => part.trim())
    .join(', ')
}

/**
 * Turns coordinates into a short, human-readable area name via Mapbox's
 * Geocoding API — the one place this happens, so every caller of
 * useUserLocation's setManualLocation/requestDeviceLocation gets a real
 * areaLabel instead of leaving it null. Never throws: a failed lookup (no
 * token, network error, no match) just means no label, not a broken flow.
 */
export async function reverseGeocode(location: LatLng): Promise<string | null> {
  if (!MAPBOX_TOKEN) return null

  try {
    const params = new URLSearchParams({
      types: 'neighborhood,locality,place',
      limit: '1',
      access_token: MAPBOX_TOKEN,
    })
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${location.longitude},${location.latitude}.json?${params}`
    )
    if (!res.ok) return null

    const data = await res.json()
    const placeName = data.features?.[0]?.place_name
    return typeof placeName === 'string' ? shortenPlaceName(placeName) : null
  } catch {
    return null
  }
}
