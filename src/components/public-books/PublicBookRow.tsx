import Link from 'next/link'
import Image from 'next/image'
import { BookOpen } from 'lucide-react'
import clsx from 'clsx'
import { CONDITION_LABELS } from '@/lib/discover/types'
import type { PublicBookPin } from '@/lib/public-books/types'

/** Compact list entry for the map's side panel — the full card (with the
 * borrow button) shows on the map once a pin or row is picked. */
export function PublicBookRow({
  book,
  selected,
  onSelect,
  onHover,
}: {
  book: PublicBookPin
  selected: boolean
  onSelect: () => void
  onHover: (hovering: boolean) => void
}) {
  return (
    <li
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={clsx(
        'flex items-stretch gap-3 rounded-xl border bg-card p-3 transition-colors',
        selected ? 'border-primary' : 'border-border hover:border-ink/30'
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md bg-muted">
          {book.cover ? (
            <Image src={book.cover} alt="" fill sizes="44px" loading="lazy" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-muted-foreground">
              <BookOpen className="h-4 w-4" aria-hidden />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 block font-display text-[15px] font-semibold leading-snug text-foreground">
            {book.title}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {[book.areaLabel ?? 'Ahmedabad', book.language, CONDITION_LABELS[book.condition]].join(' · ')}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 flex-col items-end justify-between text-right">
        <p className="leading-none">
          <span className="font-display text-lg font-semibold tabular-nums text-foreground">
            {book.depositPoints.toLocaleString('en-IN')}
          </span>
          <span className="block pt-0.5 text-[11px] text-muted-foreground">pts deposit</span>
        </p>
        <Link
          href={`/auth/signup?redirectTo=${encodeURIComponent(`/discover/${book.id}`)}`}
          className="text-xs font-medium text-primary hover:text-accent"
        >
          Borrow →
        </Link>
      </div>
    </li>
  )
}
