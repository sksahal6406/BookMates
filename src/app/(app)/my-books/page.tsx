'use client'

import Link from 'next/link'
import { AlertCircle, Plus } from 'lucide-react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useSession } from '@/components/auth/SessionProvider'
import { useMyBooks } from '@/lib/my-books/use-my-books'
import { MyBookCard, MyBookCardSkeleton } from '@/components/my-books/MyBookCard'

export default function MyBooksPage() {
  const { profile } = useSession()
  const query = useMyBooks()
  const [gridRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' })

  if (!profile) return null

  const books = query.data?.books ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
            My Books
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Books you&apos;ve listed for other readers to borrow.
          </p>
        </div>

        <Link
          href="/my-books/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add a book
        </Link>
      </header>

      {query.isError ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">We couldn&apos;t load your books.</p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            Try again
          </button>
        </div>
      ) : query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <MyBookCardSkeleton key={i} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">
            You haven&apos;t listed any books yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            List a book to start earning lending points while it finds a new reader.
          </p>
          <Link
            href="/my-books/new"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add a book
          </Link>
        </div>
      ) : (
        <div ref={gridRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <MyBookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  )
}
