'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { DEFAULT_CENTER } from '@/lib/geo/constants'
import type { MapBounds, PublicBookPin } from '@/lib/public-books/types'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

function bookMarkerElement(book: PublicBookPin, isSelected: boolean): HTMLElement {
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

export function PublicBooksMap({
  books,
  selectedId,
  onSelect,
  onViewportChange,
  fitTo,
}: {
  books: PublicBookPin[]
  selectedId: string | null
  onSelect: (book: PublicBookPin | null) => void
  /** Fired once the map settles after a pan, zoom or recentre. */
  onViewportChange: (bounds: MapBounds) => void
  /** Set when an area filter is picked — the map flies to frame these bounds once. */
  fitTo: MapBounds | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const [ready, setReady] = useState(false)
  // Latest callback without re-subscribing the map listener on every render.
  const onViewportChangeRef = useRef(onViewportChange)
  useEffect(() => {
    onViewportChangeRef.current = onViewportChange
  }, [onViewportChange])

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !MAPBOX_TOKEN) return

    mapboxgl.accessToken = MAPBOX_TOKEN
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: DEFAULT_CENTER,
      zoom: 12,
      // Keeps the visible area under the API's viewport size cap.
      minZoom: 8,
      attributionControl: false,
    })
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')

    function reportViewport() {
      const b = map.getBounds()
      if (!b) return
      onViewportChangeRef.current({
        west: b.getWest(),
        south: b.getSouth(),
        east: b.getEast(),
        north: b.getNorth(),
      })
    }

    // There's no viewer location to fitBounds to here (unlike Discover's
    // radius circle), so the first viewport has to be reported explicitly on
    // load — otherwise nothing would fetch until the visitor first pans.
    map.on('load', () => {
      setReady(true)
      reportViewport()
    })
    // moveend covers pan, zoom and fitBounds alike, and only fires once the
    // camera stops — so a drag is one report, not one per frame.
    map.on('moveend', reportViewport)
    mapRef.current = map

    const markers = markersRef.current

    return () => {
      markers.forEach((marker) => marker.remove())
      markers.clear()
      map.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [])

  // Fly to frame an area filter's books, once per selection.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !fitTo) return

    if (fitTo.west === fitTo.east && fitTo.south === fitTo.north) {
      map.flyTo({ center: [fitTo.west, fitTo.south], zoom: 14, duration: 600 })
    } else {
      map.fitBounds(
        [
          [fitTo.west, fitTo.south],
          [fitTo.east, fitTo.north],
        ],
        { padding: 64, duration: 600 }
      )
    }
  }, [fitTo, ready])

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
        Map unavailable — NEXT_PUBLIC_MAPBOX_TOKEN is not set.
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full overflow-hidden rounded-2xl" />
}
