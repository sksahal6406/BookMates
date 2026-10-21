'use client'

import type { BookCondition } from '@prisma/client'
import { CONDITION_LABELS, type DiscoverFilters } from '@/lib/discover/types'
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '@/lib/discover/options'

const selectClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

/** Search text lives in its own box, so it isn't counted as a filter chip. */
export function countActiveFilters(filters: DiscoverFilters): number {
  return Object.entries(filters).filter(
    ([key, value]) => key !== 'q' && value !== undefined && value !== ''
  ).length
}

export function FiltersPanel({
  filters,
  onChange,
}: {
  filters: DiscoverFilters
  onChange: (filters: DiscoverFilters) => void
}) {
  function update<K extends keyof DiscoverFilters>(key: K, value: DiscoverFilters[K]) {
    onChange({ ...filters, [key]: value })
  }

  function numberOrUndefined(raw: string): number | undefined {
    if (raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Genre</span>
          <select
            className={selectClass}
            value={filters.genre ?? ''}
            onChange={(e) => update('genre', e.target.value || undefined)}
          >
            <option value="">Any genre</option>
            {GENRE_OPTIONS.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Language</span>
          <select
            className={selectClass}
            value={filters.language ?? ''}
            onChange={(e) => update('language', e.target.value || undefined)}
          >
            <option value="">Any language</option>
            {LANGUAGE_OPTIONS.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Condition</span>
          <select
            className={selectClass}
            value={filters.condition ?? ''}
            onChange={(e) =>
              update('condition', (e.target.value || undefined) as BookCondition | undefined)
            }
          >
            <option value="">Any condition</option>
            {(Object.keys(CONDITION_LABELS) as BookCondition[]).map((condition) => (
              <option key={condition} value={condition}>
                {CONDITION_LABELS[condition]}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Deposit (points)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Min"
              aria-label="Minimum deposit points"
              className={selectClass}
              value={filters.minDeposit ?? ''}
              onChange={(e) => update('minDeposit', numberOrUndefined(e.target.value))}
            />
            <span className="text-muted-foreground">–</span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Max"
              aria-label="Maximum deposit points"
              className={selectClass}
              value={filters.maxDeposit ?? ''}
              onChange={(e) => update('maxDeposit', numberOrUndefined(e.target.value))}
            />
          </div>
        </div>
      </div>

      {countActiveFilters(filters) > 0 && (
        <button
          type="button"
          onClick={() => onChange({ q: filters.q })}
          className="mt-4 text-sm font-medium text-primary hover:text-accent"
        >
          Clear all filters
        </button>
      )}
    </div>
  )
}
