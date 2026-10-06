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

      {!profile.emailVerified && (
        <p className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-foreground">
          Verify your email before you list a book. Check your inbox for the link, or use the
          resend button at the top of the page.
        </p>
      )}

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
