'use client'

import { useCallback, useState } from 'react'
import { useSession } from '@/components/auth/SessionProvider'
import type { LatLng } from '@/lib/geo/distance'
import { reverseGeocode } from '@/lib/geo/reverse-geocode'

export type LocationSource = 'profile' | 'device' | 'manual'
export type LocationStatus = 'unknown' | 'locating' | 'ready' | 'error'

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10_000,
  maximumAge: 5 * 60 * 1000,
}

function messageForError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Location permission was blocked. You can set your area manually instead."
    case error.POSITION_UNAVAILABLE:
      return "We couldn't get a location from your device. Try setting your area manually."
    case error.TIMEOUT:
      return 'Finding your location took too long. Try again, or set your area manually.'
    default:
      return 'Something went wrong finding your location.'
  }
}

/**
 * Resolves "where is this user" for Discover, in priority order:
 *   1. the location saved on their profile (instant, no prompt)
 *   2. the device, but only when they ask for it — we never fire the browser
 *      permission prompt on page load, since a prompt with no context is
 *      usually dismissed and then hard to recover from
 *   3. a manual pin they drop themselves
 *
 * Device and manual locations are persisted to the profile so the next visit
 * starts at step 1.
 */
export function useUserLocation() {
  const { profile, refreshProfile } = useSession()

  // Anything the user picks this session overrides the saved profile value.
  // Derived rather than copied into state on mount, so a profile refresh after
  // saving can't clobber the pin they just chose.
  const [override, setOverride] = useState<{ location: LatLng; source: LocationSource } | null>(
    null
  )
  const [phase, setPhase] = useState<'idle' | 'locating' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const profileLocation =
    profile && profile.latitude !== null && profile.longitude !== null
      ? { latitude: profile.latitude, longitude: profile.longitude }
      : null

  const location = override?.location ?? profileLocation
  const source: LocationSource | null = override?.source ?? (profileLocation ? 'profile' : null)
  const status: LocationStatus =
    phase === 'locating' ? 'locating' : phase === 'error' ? 'error' : location ? 'ready' : 'unknown'

  const persist = useCallback(
    async (next: LatLng, areaLabel?: string) => {
      try {
        const res = await fetch('/api/profile/location', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ ...next, areaLabel }),
        })
        if (res.ok) await refreshProfile()
      } catch {
        // A failed save is not fatal — the location still works for this
        // session, we just re-ask next time.
      }
    },
    [refreshProfile]
  )

  const requestDeviceLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setPhase('error')
      setError('This browser does not support location. Set your area manually instead.')
      return
    }

    setPhase('locating')
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }
        setOverride({ location: next, source: 'device' })
        setPhase('idle')
        void reverseGeocode(next).then((areaLabel) => persist(next, areaLabel ?? undefined))
      },
      (geoError) => {
        setPhase('error')
        setError(messageForError(geoError))
      },
      GEOLOCATION_OPTIONS
    )
  }, [persist])

  const setManualLocation = useCallback(
    (next: LatLng, areaLabel?: string) => {
      setOverride({ location: next, source: 'manual' })
      setPhase('idle')
      setError(null)
      // A manually dropped pin has no label of its own — look one up unless
      // the caller already has one (e.g. picked from a search result).
      void (areaLabel
        ? persist(next, areaLabel)
        : reverseGeocode(next).then((resolved) => persist(next, resolved ?? undefined)))
    },
    [persist]
  )

  return {
    location,
    source,
    status,
    error,
    areaLabel: profile?.areaLabel ?? null,
    requestDeviceLocation,
    setManualLocation,
  }
}
