'use client'

import { useParams, useRouter } from 'next/navigation'
import { useSession } from '@/components/auth/SessionProvider'
import { BookForm } from '@/components/my-books/BookForm'
import { useMyBooks, useUpdateBook } from '@/lib/my-books/use-my-books'

export default function EditBookPage() {
  const { profile } = useSession()
  const router = useRouter()
  const params = useParams<{ bookId: string }>()
  const { data, isPending } = useMyBooks()
  const updateBook = useUpdateBook()

  if (!profile) return null

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const book = data?.books.find((b) => b.id === params.bookId)

  if (!book) {
    return <p className="text-sm text-muted-foreground">Book not found.</p>
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
        Edit book
      </h1>

      <BookForm
        initial={book}
        submitLabel="Save changes"
        submitting={updateBook.isPending}
        onSubmit={(formData) => {
          updateBook.mutate(
            { id: book.id, formData },
            { onSuccess: () => router.push('/my-books') }
          )
        }}
      />

      {updateBook.isError && (
        <p className="text-sm text-accent">{(updateBook.error as Error).message}</p>
      )}
    </div>
  )
}
