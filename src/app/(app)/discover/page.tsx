'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { AlertCircle, List, Map as MapIcon, Pencil, Search, SlidersHorizontal, X } from 'lucide-react'
import { DEFAULT_RADIUS, RADIUS_OPTIONS, type RadiusMeters } from '@/lib/geo/constants'
import { useUserLocation } from '@/hooks/use-user-location'
import { useMapBooks, useNearbyBooks } from '@/lib/discover/use-nearby-books'
import type { DiscoverFilters, MapBounds, NearbyBook } from '@/lib/discover/types'
import { LocationGate } from '@/components/discover/LocationGate'
import { ManualLocationPicker } from '@/components/discover/ManualLocationPicker'
import { RadiusChips } from '@/components/discover/RadiusChips'
import { FiltersPanel, countActiveFilters } from '@/components/discover/FiltersPanel'
import { BookCard, BookCardSkeleton } from '@/components/discover/BookCard'
import { DiscoverMap } from '@/components/discover/DiscoverMap'

const SEARCH_DEBOUNCE_MS = 350
const VIEWPORT_DEBOUNCE_MS = 300

export default function DiscoverPage() {
  const { location, status, error, areaLabel, requestDeviceLocation, setManualLocation } =
    useUserLocation()

  const [radius, setRadius] = useState<RadiusMeters>(DEFAULT_RADIUS)
  const [filters, setFilters] = useState<DiscoverFilters>({})
  const [searchInput, setSearchInput] = useState('')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [showFilters, setShowFilters] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [selected, setSelected] = useState<NearbyBook | null>(null)
  const [viewport, setViewport] = useState<MapBounds | null>(null)

  // Debounce typing so each keystroke isn't a request.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => ({ ...current, q: searchInput.trim() || undefined }))
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Debounced so a drag-then-zoom settles into one viewport request.
  const viewportTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleViewportChange = useCallback((bounds: MapBounds) => {
    if (viewportTimer.current) clearTimeout(viewportTimer.current)
    viewportTimer.current = setTimeout(() => setViewport(bounds), VIEWPORT_DEBOUNCE_MS)
  }, [])
  useEffect(
    () => () => {
      if (viewportTimer.current) clearTimeout(viewportTimer.current)
    },
    []
  )

  const query = useNearbyBooks(location, radius, filters)
  const books = useMemo(() => query.data?.books ?? [], [query.data])
  // Inside the circle the map shows exactly what the list does; books from
  // places the user has panned to beyond it are added on top.
  const outsideBooks = useMapBooks(location, radius, filters, viewport, view === 'map')
  const mapBooks = useMemo(() => {
    const ids = new Set(books.map((b) => b.id))
    return [...books, ...outsideBooks.filter((b) => !ids.has(b.id))]
  }, [books, outsideBooks])
  const activeFilterCount = countActiveFilters(filters)

  const widerRadii = useMemo(
    () => RADIUS_OPTIONS.filter((option) => option > radius),
    [radius]
  )

  if (!location) {
    return (
      <>
        <header className="mb-8">
          <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
            Discover books
          </h1>
        </header>

        <LocationGate
          status={status}
          error={error}
          onUseDevice={requestDeviceLocation}
          onSetManually={() => setShowPicker(true)}
        />

        {showPicker && (
          <ManualLocationPicker
            onConfirm={(next, label) => {
              setManualLocation(next, label)
              setShowPicker(false)
            }}
            onCancel={() => setShowPicker(false)}
          />
        )}
      </>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
            Discover books
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {areaLabel ? `Near ${areaLabel}` : 'Books from readers near you'}
            {' · '}
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="inline-flex items-center gap-1 font-medium text-primary hover:text-accent"
            >
              <Pencil className="h-3 w-3" aria-hidden />
              Change area
            </button>
          </p>
        </div>

        <div className="inline-flex rounded-full border border-border bg-card p-1">
          {([
            ['list', List, 'List'],
            ['map', MapIcon, 'Map'],
          ] as const).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                view === key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-50 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or author"
            aria-label="Search books by title or author"
            className="w-full rounded-full border border-border bg-card py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </div>

        <RadiusChips value={radius} onChange={setRadius} />

        <button
          type="button"
          onClick={() => setShowFilters((open) => !open)}
          aria-expanded={showFilters}
          className={clsx(
            'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
            activeFilterCount > 0
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border bg-card text-muted-foreground hover:text-foreground'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {showFilters && <FiltersPanel filters={filters} onChange={setFilters} />}

      {query.isError ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            We couldn&apos;t load books near you.
          </p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            Try again
          </button>
        </div>
      ) : view === 'map' ? (
        <div className="relative h-[60vh] min-h-95">
          <DiscoverMap
            center={location}
            radiusMeters={radius}
            books={mapBooks}
            onViewportChange={handleViewportChange}
            selectedId={selected?.id ?? null}
            onSelect={setSelected}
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
                <BookCard book={selected} />
              </div>
            </div>
          )}
        </div>
      ) : query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Nothing within {radius / 1000} km yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {activeFilterCount > 0 || filters.q
              ? 'Try widening the radius or clearing a filter.'
              : 'BookMates is young in your area. Widen the search, or list a book and get things started.'}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {widerRadii.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRadius(option)}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
              >
                Try {option / 1000} km
              </button>
            ))}
            {(activeFilterCount > 0 || filters.q) && (
              <button
                type="button"
                onClick={() => {
                  setFilters({})
                  setSearchInput('')
                }}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Clear search & filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {books.length} {books.length === 1 ? 'book' : 'books'} within {radius / 1000} km
            {query.isFetching && ' · updating…'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </>
      )}

      {showPicker && (
        <ManualLocationPicker
          initial={location}
          onConfirm={(next, label) => {
            setManualLocation(next, label)
            setShowPicker(false)
          }}
          onCancel={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}
