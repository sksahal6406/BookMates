'use client'

import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Pencil, Trash2 } from 'lucide-react'
import type { Book, BookStatus } from '@prisma/client'
import { CONDITION_LABELS } from '@/lib/discover/types'
import { useDeleteBook } from '@/lib/my-books/use-my-books'

const STATUS_LABELS: Record<BookStatus, string> = {
  available: 'Available',
  borrowed: 'Borrowed',
  unavailable: 'Unavailable',
}

const STATUS_CLASSES: Record<BookStatus, string> = {
  available: 'bg-secondary/10 text-secondary',
  borrowed: 'bg-primary/10 text-primary',
  unavailable: 'bg-muted text-muted-foreground',
}

export function MyBookCard({ book }: { book: Book }) {
  const deleteBook = useDeleteBook()
  const cover = book.photos[0]

  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-col sm:gap-0 sm:p-0">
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
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS_CLASSES[book.status]}`}>
            {STATUS_LABELS[book.status]}
          </span>
        </div>

        <p className="mt-0.5 truncate text-sm text-muted-foreground">{book.author}</p>
        <p className="mt-1 text-xs text-muted-foreground">{CONDITION_LABELS[book.condition]}</p>

        <p className="mt-3 text-sm">
          <span className="font-display text-lg font-semibold text-foreground">
            {book.depositPoints.toLocaleString('en-IN')}
          </span>
          <span className="text-muted-foreground"> pts deposit</span>
        </p>

        <div className="mt-4 flex items-center gap-3">
          <Link
            href={`/my-books/${book.id}/edit`}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete "${book.title}"? This can't be undone.`)) {
                deleteBook.mutate(book.id)
              }
            }}
            disabled={deleteBook.isPending}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-accent hover:bg-muted disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

export function MyBookCardSkeleton() {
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
