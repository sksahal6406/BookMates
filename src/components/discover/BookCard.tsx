import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, MapPin, ShieldCheck, Star } from 'lucide-react'
import { formatDistance } from '@/lib/geo/distance'
import { CONDITION_LABELS, type NearbyBook } from '@/lib/discover/types'

export function BookCard({ book }: { book: NearbyBook }) {
  const cover = book.photos[0]

  return (
    <Link
      href={`/discover/${book.id}`}
      className="group flex gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:flex-col sm:gap-0 sm:p-0"
    >
      <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-44 sm:w-full sm:rounded-b-none sm:rounded-t-2xl">
        {cover ? (
          <Image
            src={cover}
            alt={book.title}
            fill
            sizes="(max-width: 640px) 20vw, 240px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <BookOpen className="h-7 w-7" aria-hidden />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-semibold leading-snug text-foreground line-clamp-2">
            {book.title}
          </h3>
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {CONDITION_LABELS[book.condition]}
          </span>
        </div>

        <p className="mt-0.5 truncate text-sm text-muted-foreground">{book.author}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {formatDistance(book.distanceKm)}
            {book.areaLabel ? ` · ${book.areaLabel}` : ''}
          </span>
          {book.ratingAvg !== null && (
            <span className="inline-flex items-center gap-1" title={`${book.ratingCount} reviews`}>
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
              {book.ratingAvg.toFixed(1)}
            </span>
          )}
          {book.owner.isVerified && (
            <span className="inline-flex items-center gap-1 text-secondary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              Verified
            </span>
          )}
        </div>

        <p className="mt-3 text-sm">
          <span className="font-display text-lg font-semibold text-foreground">
            {book.depositPoints.toLocaleString('en-IN')}
          </span>
          <span className="text-muted-foreground"> pts refundable deposit</span>
        </p>
      </div>
    </Link>
  )
}

export function BookCardSkeleton() {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-col sm:gap-0 sm:p-0">
      <div className="h-28 w-20 shrink-0 animate-pulse rounded-lg bg-muted sm:h-44 sm:w-full sm:rounded-b-none sm:rounded-t-2xl" />
      <div className="flex-1 space-y-2 sm:p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  )
}
