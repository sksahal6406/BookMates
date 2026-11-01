import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, MapPin } from 'lucide-react'
import { CONDITION_LABELS } from '@/lib/discover/types'
import type { PublicBookPin } from '@/lib/public-books/types'

/** The anonymous preview shown on the public map — deliberately has no
 * owner info, and its "Borrow this book" action sends an unauthenticated
 * visitor straight to signup, carrying the book id through so they land
 * back on it once they're in. */
export function PublicBookCard({ book }: { book: PublicBookPin }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex gap-3">
        <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
          {book.cover ? (
            <Image src={book.cover} alt={book.title} fill sizes="56px" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <BookOpen className="h-5 w-5" aria-hidden />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-semibold leading-snug text-foreground line-clamp-2">
            {book.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {book.areaLabel ?? 'Ahmedabad'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            <span className="rounded-full bg-muted px-2 py-0.5">{CONDITION_LABELS[book.condition]}</span>
            <span className="rounded-full bg-muted px-2 py-0.5">{book.language}</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm">
        <span className="font-display text-lg font-semibold text-foreground">
          {book.depositPoints.toLocaleString('en-IN')}
        </span>
        <span className="text-muted-foreground"> pts refundable deposit</span>
      </p>

      <Link
        href={`/auth/signup?redirectTo=${encodeURIComponent(`/discover/${book.id}`)}`}
        className="mt-3 block rounded-lg bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground hover:bg-accent"
      >
        Borrow this book
      </Link>
    </div>
  )
}
