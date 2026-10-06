'use client'

import { Star } from 'lucide-react'

/** Display-only stars. `value` may be fractional for an average. */
export function StarDisplay({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i <= Math.round(value) ? 'fill-primary text-primary' : 'text-border'}`}
          aria-hidden
        />
      ))}
    </span>
  )
}

/** Pick-a-rating control for the review form. */
export function StarPicker({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i === 1 ? '' : 's'}`}
          onClick={() => onChange(i)}
          className="rounded p-0.5 hover:scale-110"
        >
          <Star className={`h-6 w-6 ${i <= value ? 'fill-primary text-primary' : 'text-border'}`} aria-hidden />
        </button>
      ))}
    </div>
  )
}
