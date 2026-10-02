'use client'

import { useRouter } from 'next/navigation'
import { useSession } from '@/components/auth/SessionProvider'
import { BookForm } from '@/components/my-books/BookForm'
import { useCreateBook } from '@/lib/my-books/use-my-books'

export default function NewBookPage() {
  const { profile } = useSession()
  const router = useRouter()
  const createBook = useCreateBook()

  if (!profile) return null

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
        List a book
      </h1>

      <BookForm
        submitLabel="List book"
        submitting={createBook.isPending}
        onSubmit={(formData) => {
          createBook.mutate(formData, {
            onSuccess: () => router.push('/my-books'),
          })
        }}
      />

      {createBook.isError && (
        <p className="text-sm text-accent">{(createBook.error as Error).message}</p>
      )}
    </div>
  )
}
