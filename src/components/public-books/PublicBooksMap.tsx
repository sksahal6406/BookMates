'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { DEFAULT_CENTER } from '@/lib/geo/constants'
import type { MapBounds, PublicBookPin } from '@/lib/public-books/types'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

// Basemap recolour — the stock light-v11 is cool grey, which fights the
// cream/terracotta palette. Values mirror the tokens in globals.css.
const MAP_COLORS = {
  land: '#f3ecdc',
  water: '#c9d8cf',
  green: '#dde4cc',
  label: '#6b6154',
  labelHalo: '#faf6ee',
}

function warmUpBasemap(map: mapboxgl.Map) {
  const layers = map.getStyle()?.layers ?? []
  for (const layer of layers) {
    try {
      const id = layer.id
      if (layer.type === 'background') {
        map.setPaintProperty(id, 'background-color', MAP_COLORS.land)
      } else if (layer.type === 'fill') {
        if (/water/.test(id)) map.setPaintProperty(id, 'fill-color', MAP_COLORS.water)
        else if (/park|green|wood|grass|pitch|national/.test(id))
          map.setPaintProperty(id, 'fill-color', MAP_COLORS.green)
        else if (/^land$|landcover|landuse/.test(id)) map.setPaintProperty(id, 'fill-color', MAP_COLORS.land)
      } else if (layer.type === 'symbol') {
        map.setPaintProperty(id, 'text-color', MAP_COLORS.label)
        map.setPaintProperty(id, 'text-halo-color', MAP_COLORS.labelHalo)
      }
    } catch {
      // A layer that doesn't take that property is simply left as-is.
    }
  }
}

type PinState = 'idle' | 'hover' | 'selected'

const TAG_BASE =
  'block rounded-md border px-2 py-0.5 text-[13px] font-semibold leading-5 tabular-nums shadow-[0_1px_2px_rgba(23,20,15,0.3)] transition-colors'
const TAIL_BASE = 'mx-auto -mt-1 block h-2 w-2 rotate-45 border-b border-r transition-colors'

const PIN_STYLES: Record<PinState, { tag: string; tail: string }> = {
  idle: { tag: 'border-ink/25 bg-card text-foreground', tail: 'border-ink/25 bg-card' },
  hover: {
    tag: 'border-secondary bg-secondary text-secondary-foreground',
    tail: 'border-secondary bg-secondary',
  },
  selected: {
    tag: 'border-primary bg-primary text-primary-foreground',
    tail: 'border-primary bg-primary',
  },
}

/** A price-tag style pin: the deposit in points, with a small pointer to the spot. */
function createPin(book: PublicBookPin): HTMLButtonElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'block cursor-pointer focus:outline-none'
  // textContent only — titles are user-supplied.
  el.setAttribute('aria-label', `${book.title}, ${book.depositPoints} points deposit`)

  const tag = document.createElement('span')
  tag.dataset.role = 'tag'
  tag.textContent = book.depositPoints.toLocaleString('en-IN')

  const tail = document.createElement('span')
  tail.dataset.role = 'tail'

  el.append(tag, tail)
  applyPinState(el, 'idle')
  return el
}

function applyPinState(el: HTMLElement, state: PinState) {
  const tag = el.querySelector<HTMLElement>('[data-role="tag"]')
  const tail = el.querySelector<HTMLElement>('[data-role="tail"]')
  if (tag) tag.className = `${TAG_BASE} ${PIN_STYLES[state].tag}`
  if (tail) tail.className = `${TAIL_BASE} ${PIN_STYLES[state].tail}`
  el.style.zIndex = state === 'idle' ? '' : state === 'selected' ? '3' : '2'
}

export function PublicBooksMap({
  books,
  selectedId,
  hoveredId,
  onSelect,
  onViewportChange,
  fitTo,
}: {
  books: PublicBookPin[]
  selectedId: string | null
  /** Set while the pointer is over a book in the side list. */
  hoveredId: string | null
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

  // Latest callbacks without re-subscribing map listeners or rebuilding pins.
  const onViewportChangeRef = useRef(onViewportChange)
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onViewportChangeRef.current = onViewportChange
    onSelectRef.current = onSelect
  }, [onViewportChange, onSelect])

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
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right')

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
      warmUpBasemap(map)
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

  // Pins — only added/removed as the book set changes. Highlighting is a
  // separate effect below, so hovering or selecting never rebuilds them.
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
      if (markers.has(book.id)) continue
      const element = createPin(book)
      element.addEventListener('click', (event) => {
        event.stopPropagation()
        onSelectRef.current(book)
      })
      const marker = new mapboxgl.Marker({ element, anchor: 'bottom' })
        .setLngLat([book.longitude, book.latitude])
        .addTo(map)
      markers.set(book.id, marker)
    }
  }, [books, ready])

  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      applyPinState(
        marker.getElement(),
        id === selectedId ? 'selected' : id === hoveredId ? 'hover' : 'idle'
      )
    })
  }, [selectedId, hoveredId, books, ready])

  // Picking a book from the list can pick one that's off-screen — bring it in.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !selectedId) return
    const book = books.find((b) => b.id === selectedId)
    if (!book) return
    if (!map.getBounds()?.contains([book.longitude, book.latitude])) {
      map.easeTo({ center: [book.longitude, book.latitude], duration: 500 })
    }
    // Only when the selection changes — not on every pan/refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Map unavailable — NEXT_PUBLIC_MAPBOX_TOKEN is not set.
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full" />
}
