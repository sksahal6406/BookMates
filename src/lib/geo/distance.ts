import { METERS_PER_DEG_LAT } from "./constants"

export interface LatLng {
  latitude: number
  longitude: number
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/**
 * Lat/lng window that fully contains a circle. Used to narrow the query on the
 * `[latitude, longitude]` index before the exact distance check — a cheap
 * stand-in for PostGIS `ST_DWithin` that needs no extension.
 */
export function boundingBox(center: LatLng, radiusMeters: number) {
  const latDelta = radiusMeters / METERS_PER_DEG_LAT
  const cosLat = Math.max(Math.cos((center.latitude * Math.PI) / 180), 0.01)
  const lngDelta = latDelta / cosLat

  return {
    minLatitude: center.latitude - latDelta,
    maxLatitude: center.latitude + latDelta,
    minLongitude: center.longitude - lngDelta,
    maxLongitude: center.longitude + lngDelta,
  }
}

/** "450 m" / "1.2 km" / "7 km" — compact enough for a card badge. */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(Math.round((km * 1000) / 50) * 50, 50)} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}
