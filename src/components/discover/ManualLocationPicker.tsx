'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MapPin, X } from 'lucide-react'
import { DEFAULT_CENTER } from '@/lib/geo/constants'
import type { LatLng } from '@/lib/geo/distance'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

/**
 * Fallback for when device geolocation is denied or unavailable: the user pans
 * the map so the fixed centre pin sits on their area, then confirms. A pin
 * they place themselves is also the honest option — it lets someone set their
 * neighbourhood without handing over an exact GPS fix.
 */
export function ManualLocationPicker({
  initial,
  onConfirm,
  onCancel,
}: {
  initial?: LatLng | null
  onConfirm: (location: LatLng) => void
  onCancel: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const [center, setCenter] = useState<LatLng>(
    initial ?? { latitude: DEFAULT_CENTER[1], longitude: DEFAULT_CENTER[0] }
  )

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !MAPBOX_TOKEN) return

    mapboxgl.accessToken = MAPBOX_TOKEN
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [center.longitude, center.latitude],
      zoom: 13,
      attributionControl: false,
    })
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
    map.on('moveend', () => {
      const next = map.getCenter()
      setCenter({ latitude: next.lat, longitude: next.lng })
    })
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only setup
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/50" onClick={onCancel} />

      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="font-display text-lg font-semibold">Set your area</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {MAPBOX_TOKEN ? (
          <div className="relative h-72">
            <div ref={containerRef} className="h-full w-full" />
            {/* Fixed centre pin — the map moves beneath it. */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
              <MapPin className="h-8 w-8 fill-primary text-primary-foreground drop-shadow" />
            </div>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Map unavailable — NEXT_PUBLIC_MAPBOX_TOKEN is not set.
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Drag the map so the pin covers your neighbourhood.
          </p>
          <button
            type="button"
            onClick={() => onConfirm(center)}
            disabled={!MAPBOX_TOKEN}
            className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-50"
          >
            Use this area
          </button>
        </div>
      </div>
    </div>
  )
}
