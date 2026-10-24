'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { degreesPerMeterLongitude, METERS_PER_DEG_LAT } from '@/lib/geo/constants'
import type { LatLng } from '@/lib/geo/distance'
import type { MapBounds, NearbyBook } from '@/lib/discover/types'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''
const RADIUS_SOURCE_ID = 'search-radius'

/** Polygon approximating the search circle, for the shaded radius overlay. */
function radiusPolygon(center: LatLng, radiusMeters: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const steps = 72
  const latDelta = radiusMeters / METERS_PER_DEG_LAT
  const lngDelta = radiusMeters * degreesPerMeterLongitude(center.latitude)

  const ring: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * 2 * Math.PI
    return [
      center.longitude + Math.cos(angle) * lngDelta,
      center.latitude + Math.sin(angle) * latDelta,
    ]
  })

  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

function bookMarkerElement(book: NearbyBook, isSelected: boolean): HTMLElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.setAttribute('aria-label', book.title)
  el.className = [
    'flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-semibold shadow-md transition-transform',
    isSelected ? 'scale-110 bg-[#2f4a3c] text-white' : 'bg-[#bc4a26] text-white',
  ].join(' ')
  // textContent, never innerHTML — book titles are user-supplied.
  el.textContent = String(book.depositPoints)
  return el
}

export function DiscoverMap({
  center,
  radiusMeters,
  books,
  selectedId,
  onSelect,
  onViewportChange,
}: {
  center: LatLng
  radiusMeters: number
  books: NearbyBook[]
  selectedId: string | null
  onSelect: (book: NearbyBook | null) => void
  /** Fired once the map settles after a pan, zoom or recentre. */
  onViewportChange: (bounds: MapBounds) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null)
  const [ready, setReady] = useState(false)
  // Latest callback without re-subscribing the map listener on every render.
  const onViewportChangeRef = useRef(onViewportChange)
  useEffect(() => {
    onViewportChangeRef.current = onViewportChange
  }, [onViewportChange])

  // Create the map once; `center`/`radius` changes are handled by the effects
  // below so the instance is never torn down mid-session.
  useEffect(() => {
    if (!containerRef.current || mapRef.current || !MAPBOX_TOKEN) return

    mapboxgl.accessToken = MAPBOX_TOKEN
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [center.longitude, center.latitude],
      zoom: 13,
      // Keeps the visible area under the API's viewport size cap.
      minZoom: 8,
      attributionControl: false,
    })
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
    map.on('load', () => setReady(true))
    // moveend covers pan, zoom and the fitBounds recentre alike, and only fires
    // once the camera stops — so a drag is one report, not one per frame.
    map.on('moveend', () => {
      const b = map.getBounds()
      if (!b) return
      onViewportChangeRef.current({
        west: b.getWest(),
        south: b.getSouth(),
        east: b.getEast(),
        north: b.getNorth(),
      })
    })
    mapRef.current = map

    const markers = markersRef.current

    return () => {
      markers.forEach((marker) => marker.remove())
      markers.clear()
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only setup
  }, [])

  // Radius overlay + recentre.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    const data = radiusPolygon(center, radiusMeters)
    const existing = map.getSource(RADIUS_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined

    if (existing) {
      existing.setData(data)
    } else {
      map.addSource(RADIUS_SOURCE_ID, { type: 'geojson', data })
      map.addLayer({
        id: `${RADIUS_SOURCE_ID}-fill`,
        type: 'fill',
        source: RADIUS_SOURCE_ID,
        paint: { 'fill-color': '#bc4a26', 'fill-opacity': 0.06 },
      })
      map.addLayer({
        id: `${RADIUS_SOURCE_ID}-line`,
        type: 'line',
        source: RADIUS_SOURCE_ID,
        paint: { 'line-color': '#bc4a26', 'line-opacity': 0.4, 'line-width': 1.5, 'line-dasharray': [2, 2] },
      })
    }

    const latDelta = radiusMeters / METERS_PER_DEG_LAT
    const lngDelta = radiusMeters * degreesPerMeterLongitude(center.latitude)
    map.fitBounds(
      [
        [center.longitude - lngDelta, center.latitude - latDelta],
        [center.longitude + lngDelta, center.latitude + latDelta],
      ],
      { padding: 48, duration: 600 }
    )
    // `center` is a plain object re-created on every render of the parent
    // (useUserLocation doesn't memoize it) — depend on its primitives, not
    // its reference, or every unrelated re-render (e.g. selecting a marker)
    // would re-trigger this animated fitBounds and visibly "shift" the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.latitude, center.longitude, radiusMeters, ready])

  // "You are here" marker.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    if (!userMarkerRef.current) {
      const el = document.createElement('div')
      el.className = 'h-3.5 w-3.5 rounded-full border-2 border-white bg-[#2f4a3c] shadow'
      el.setAttribute('aria-label', 'Your location')
      userMarkerRef.current = new mapboxgl.Marker({ element: el })
    }
    userMarkerRef.current.setLngLat([center.longitude, center.latitude]).addTo(map)
  }, [center, ready])

  // Book pins — diffed against the previous render so panning doesn't rebuild
  // every marker.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    const markers = markersRef.current
    const nextIds = new Set(books.map((b) => b.id))

    markers.forEach((marker, id) => {
      if (!nextIds.has(id)) {
        marker.remove()
        markers.delete(id)
      }
    })

    for (const book of books) {
      const element = bookMarkerElement(book, book.id === selectedId)
      element.addEventListener('click', (event) => {
        event.stopPropagation()
        onSelect(book)
      })

      const existing = markers.get(book.id)
      if (existing) {
        existing.remove()
        markers.delete(book.id)
      }

      const marker = new mapboxgl.Marker({ element })
        .setLngLat([book.longitude, book.latitude])
        .addTo(map)
      markers.set(book.id, marker)
    }
  }, [books, selectedId, ready, onSelect])

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Map unavailable — NEXT_PUBLIC_MAPBOX_TOKEN is not set. The list view still works.
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full overflow-hidden rounded-2xl" />
}
