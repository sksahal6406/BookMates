'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MapPin, Search, X } from 'lucide-react'
import { DEFAULT_CENTER } from '@/lib/geo/constants'
import type { LatLng } from '@/lib/geo/distance'
import { searchPlaces, type PlaceResult } from '@/lib/geo/forward-geocode'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''
const SEARCH_DEBOUNCE_MS = 300

/**
 * Fallback for when device geolocation is denied or unavailable: the user pans
 * the map so the fixed centre pin sits on their area, then confirms — or types
 * an address/area name into the search box above the map and picks a result,
 * which flies the pin there directly. A pin they place themselves is also the
 * honest option — it lets someone set their neighbourhood without handing
 * over an exact GPS fix.
 */
export function ManualLocationPicker({
  initial,
  onConfirm,
  onCancel,
}: {
  initial?: LatLng | null
  onConfirm: (location: LatLng, label?: string) => void
  onCancel: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const programmaticMoveRef = useRef(false)
  const [center, setCenter] = useState<LatLng>(
    initial ?? { latitude: DEFAULT_CENTER[1], longitude: DEFAULT_CENTER[0] }
  )
  const [selectedLabel, setSelectedLabel] = useState<string | undefined>(undefined)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlaceResult[]>([])
  const [searching, setSearching] = useState(false)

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
      // A drag the user did themselves invalidates whatever place they'd
      // searched for; a programmatic flyTo from picking a result shouldn't.
      if (!programmaticMoveRef.current) setSelectedLabel(undefined)
      programmaticMoveRef.current = false
    })
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only setup
  }, [])

  useEffect(() => {
    if (!query.trim()) return

    const timeout = setTimeout(() => {
      searchPlaces(query, center)
        .then(setResults)
        .finally(() => setSearching(false))
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run on query change, not on every map pan
  }, [query])

  const handleQueryChange = (value: string) => {
    setQuery(value)
    if (value.trim()) {
      setSearching(true)
    } else {
      setResults([])
      setSearching(false)
    }
  }

  const selectResult = (place: PlaceResult) => {
    const next = { latitude: place.latitude, longitude: place.longitude }
    setCenter(next)
    setSelectedLabel(place.label)
    setQuery('')
    setResults([])
    programmaticMoveRef.current = true
    mapRef.current?.flyTo({ center: [next.longitude, next.latitude], zoom: 14 })
  }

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
          <div className="relative">
            <div className="relative px-5 py-3">
              <Search className="pointer-events-none absolute left-8 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search for an address or area…"
                className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none transition-shadow focus:border-primary focus:ring-2 focus:ring-primary"
              />
              {(searching || results.length > 0) && (
                <ul className="absolute inset-x-5 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
                  {searching ? (
                    <li className="px-3 py-2 text-sm text-muted-foreground">Searching…</li>
                  ) : (
                    results.map((place) => (
                      <li key={`${place.latitude},${place.longitude}`}>
                        <button
                          type="button"
                          onClick={() => selectResult(place)}
                          className="block w-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted"
                        >
                          {place.label}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>

            <div className="relative h-72">
              <div ref={containerRef} className="h-full w-full" />
              {/* Fixed centre pin — the map moves beneath it. */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
                <MapPin className="h-8 w-8 fill-primary text-primary-foreground drop-shadow" />
              </div>
            </div>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Map unavailable — NEXT_PUBLIC_MAPBOX_TOKEN is not set.
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
          <p className="text-xs text-muted-foreground">
            {selectedLabel ?? 'Search above, or drag the map so the pin covers your neighbourhood.'}
          </p>
          <button
            type="button"
            onClick={() => onConfirm(center, selectedLabel)}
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
