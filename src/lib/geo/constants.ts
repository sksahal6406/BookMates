// Shared geo constants. Pure math, safe to import from client components.

/** Metres per degree of latitude (close enough to constant everywhere). */
export const METERS_PER_DEG_LAT = 111_320

/** Radii the Discover page offers, in metres. 3km is the PRD default. */
export const RADIUS_OPTIONS = [3000, 5000, 10000] as const
export type RadiusMeters = (typeof RADIUS_OPTIONS)[number]
export const DEFAULT_RADIUS: RadiusMeters = 3000

/** Ahmedabad city centre — map fallback before we know where the user is. */
export const DEFAULT_CENTER: [number, number] = [72.5714, 23.0225]

export function degreesPerMeterLongitude(latitude: number): number {
  // Longitude degrees shrink towards the poles; clamp so we never divide by ~0.
  const cosLat = Math.max(Math.cos((latitude * Math.PI) / 180), 0.01)
  return 1 / (METERS_PER_DEG_LAT * cosLat)
}
