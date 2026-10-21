'use client'

import clsx from 'clsx'
import { RADIUS_OPTIONS, type RadiusMeters } from '@/lib/geo/constants'

export function RadiusChips({
  value,
  onChange,
}: {
  value: RadiusMeters
  onChange: (radius: RadiusMeters) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Search radius"
      className="inline-flex rounded-full border border-border bg-card p-1"
    >
      {RADIUS_OPTIONS.map((radius) => (
        <button
          key={radius}
          type="button"
          role="radio"
          aria-checked={value === radius}
          onClick={() => onChange(radius)}
          className={clsx(
            'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
            value === radius
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {radius / 1000} km
        </button>
      ))}
    </div>
  )
}
