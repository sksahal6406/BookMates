'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { usePublicBookAreas, usePublicBooks } from '@/lib/public-books/use-public-books'
import { PublicBooksMap } from '@/components/public-books/PublicBooksMap'
import { PublicBookCard } from '@/components/public-books/PublicBookCard'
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
  /** Server-fetched citywide snapshot — rendered as a static list below the
   * map so crawlers (and no-JS visitors) see real books, not just a map
   * shell. Not wired to the interactive map/viewport state. */
  initialBooks: PublicBookPin[]
  initialAreas: string[]
}) {
  const [viewport, setViewport] = useState<MapBounds | null>(null)
  const [area, setArea] = useState<string | undefined>(undefined)
  const [selected, setSelected] = useState<PublicBookPin | null>(null)

  const areasQuery = usePublicBookAreas(initialAreas)
  const booksQuery = usePublicBooks(viewport, area)
  const books = useMemo(() => booksQuery.data?.books ?? [], [booksQuery.data])

  // Only meaningful right after picking an area — flies the map to frame
  // that area's books once, then does nothing on later pans/zooms.
  const fitTo = useMemo(() => (area ? boundsOfBooks(books) : null), [area, books])

  const viewportTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleViewportChange = useCallback((bounds: MapBounds) => {
    if (viewportTimer.current) clearTimeout(viewportTimer.current)
    viewportTimer.current = setTimeout(() => setViewport(bounds), VIEWPORT_DEBOUNCE_MS)
  }, [])

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-foreground sm:text-5xl">
          Find a book
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Browse real books listed by readers across Ahmedabad on the map — no sign-up needed to
          look. Found one you like? Sign up to borrow it.
        </p>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-3">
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

        {area && (
          <button
            type="button"
            onClick={() => setArea(undefined)}
            className="text-sm font-medium text-primary hover:text-accent"
          >
            Clear area
          </button>
        )}
      </div>

      <div className="relative mt-6 h-[60vh] min-h-95">
        <PublicBooksMap
          books={books}
          selectedId={selected?.id ?? null}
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

      {!booksQuery.isPending && books.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          No books listed here yet — try the whole city, or a different area.
        </p>
      )}

      {initialBooks.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-semibold text-foreground">
            Books available in Ahmedabad
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A snapshot of what&apos;s listed right now — pan the map above for books near a
            specific spot.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {initialBooks.map((book) => (
              <PublicBookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
