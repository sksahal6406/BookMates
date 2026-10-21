import { METERS_PER_DEG_LAT, degreesPerMeterLongitude } from "./constants"
import type { LatLng } from "./distance"

/**
 * Location privacy for book pins.
 *
 * Books are listed from people's homes, so a borrower must never receive an
 * owner's true coordinates. Every location that leaves the server for another
 * user is snapped to the centre of a fixed ~400m grid cell.
 *
 * Why snap to a fixed grid rather than add random jitter:
 *   - Random jitter re-rolled per request can be averaged away over several
 *     requests to recover the true point.
 *   - Deterministic per-book jitter is stable, but every book gets a unique
 *     offset, so a pin still identifies one address.
 *   - A shared grid gives k-anonymity: every book in a cell reports the exact
 *     same pin and is indistinguishable from its neighbours.
 *
 * The displayed distance is computed from the snapped point too (see
 * `toNearbyBook`), not the true one. If we mixed the two — a snapped pin but
 * an exact distance — an attacker could query from three positions and
 * trilaterate the real address back out of the distances.
 *
 * Exact coordinates are only ever shared as a *meeting point* both sides
 * explicitly agree on (`Transaction.meetup*`), never as a home address.
 */
export const FUZZ_CELL_METERS = 400

export function fuzzLocation(location: LatLng): LatLng {
  const latStep = FUZZ_CELL_METERS / METERS_PER_DEG_LAT
  const snappedLatitude = (Math.floor(location.latitude / latStep) + 0.5) * latStep

  // Derive the longitude step from the *snapped* latitude so the grid stays
  // identical for every book in the cell (using the true latitude would give
  // each book a slightly different step, and so a slightly different pin).
  const lngStep = FUZZ_CELL_METERS * degreesPerMeterLongitude(snappedLatitude)
  const snappedLongitude = (Math.floor(location.longitude / lngStep) + 0.5) * lngStep

  return { latitude: snappedLatitude, longitude: snappedLongitude }
}

/**
 * Worst-case error snapping introduces: a true point can sit at a cell corner,
 * half a cell diagonal from the centre. Radius queries pad their bounding box
 * by this much so a book that snaps *into* range is not missed.
 */
export const FUZZ_MAX_SHIFT_METERS = (FUZZ_CELL_METERS * Math.SQRT2) / 2
