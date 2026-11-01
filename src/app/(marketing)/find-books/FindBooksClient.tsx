'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { usePublicBookAreas, usePublicBooks } from '@/lib/public-books/use-public-books'
import { PublicBooksMap } from '@/components/public-books/PublicBooksMap'
import { PublicBookCard } from '@/components/public-books/PublicBookCard'
import { PublicBookRow } from '@/components/public-books/PublicBookRow'
import type { MapBounds, PublicBookPin } from '@/lib/public-books/types'

const VIEWPORT_DEBOUNCE_MS = 300

/** Bounding box of a set of pins, for flying the map to frame an area filter. */
function boundsOfBooks(books: PublicBookPin[]): MapBounds | null {
  if (books.length === 0) return null
  const lats = books.map((b) => b.latitude)
  const lngs = books.map((b) => b.longitude)
  return {
    south: Math.min(...lats),
    north: Math.max(...lats),
    west: Math.min(...lngs),
    east: Math.max(...lngs),
  }
}

export function FindBooksClient({
  initialBooks,
  initialAreas,
}: {
  /** Server-fetched citywide snapshot — shown in the list and on the map until
   * the first live viewport fetch replaces it. */
  initialBooks: PublicBookPin[]
  initialAreas: string[]
}) {
  const [viewport, setViewport] = useState<MapBounds | null>(null)
  const [area, setArea] = useState<string | undefined>(undefined)
  const [selected, setSelected] = useState<PublicBookPin | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const areasQuery = usePublicBookAreas(initialAreas)
  const booksQuery = usePublicBooks(viewport, area)
  const liveBooks = booksQuery.data?.books
  // Until the first viewport fetch lands, show the server-rendered citywide
  // snapshot — so the list (and the pins) aren't empty, and crawlers get real
  // books in the HTML.
  const isLive = liveBooks !== undefined
  const visible = useMemo(() => liveBooks ?? initialBooks, [liveBooks, initialBooks])
  const books = visible

  // Only meaningful right after picking an area — flies the map to frame
  // that area's books once, then does nothing on later pans/zooms.
  const fitTo = useMemo(() => (area ? boundsOfBooks(books) : null), [area, books])

  const viewportTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleViewportChange = useCallback((bounds: MapBounds) => {
    if (viewportTimer.current) clearTimeout(viewportTimer.current)
    viewportTimer.current = setTimeout(() => setViewport(bounds), VIEWPORT_DEBOUNCE_MS)
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-semibold text-foreground sm:text-5xl">
            Find a book
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Real books from readers across Ahmedabad. Look around freely — you only need an account
            when you want to borrow one.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Area
            <select
              value={area ?? ''}
              onChange={(e) => {
                setArea(e.target.value || undefined)
                setSelected(null)
              }}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
            >
              <option value="">Whole city</option>
              {(areasQuery.data?.areas ?? []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          {area && (
            <button
              type="button"
              onClick={() => setArea(undefined)}
              className="text-sm font-medium text-primary hover:text-accent"
            >
              Clear
            </button>
          )}
        </div>
      </header>

      <div className="mt-8 grid gap-4 lg:h-[40rem] lg:grid-cols-[23rem_1fr]">
        <section aria-label="Books" className="order-2 flex min-h-0 flex-col lg:order-1">
          <p className="pb-3 text-sm text-muted-foreground" aria-live="polite">
            {visible.length === 0
              ? 'No books here yet'
              : `${visible.length} ${visible.length === 1 ? 'book' : 'books'}${
                  area ? ` in ${area}` : isLive ? ' in this part of the map' : ' across the city'
                }`}
          </p>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing listed in this spot. Zoom out, move the map, or pick another area.
            </p>
          ) : (
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 lg:pb-1">
              {visible.map((book) => (
                <PublicBookRow
                  key={book.id}
                  book={book}
                  selected={book.id === selected?.id}
                  onSelect={() => setSelected(book)}
                  onHover={(hovering) => setHoveredId(hovering ? book.id : null)}
                />
              ))}
            </ul>
          )}
        </section>

        <div className="relative order-1 h-[55vh] min-h-96 overflow-hidden rounded-2xl border border-border lg:order-2 lg:h-auto">
          <PublicBooksMap
            books={visible}
            selectedId={selected?.id ?? null}
            hoveredId={hoveredId}
            onSelect={setSelected}
            onViewportChange={handleViewportChange}
            fitTo={fitTo}
          />

          {selected && (
            <div className="absolute inset-x-3 bottom-3 sm:inset-x-auto sm:left-3 sm:w-80">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close book preview"
                  className="absolute -top-2 -right-2 z-10 rounded-full bg-card p-1 shadow ring-1 ring-border"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <PublicBookCard book={selected} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
