'use client'

import { useRouter } from 'next/navigation'
import { useSession } from '@/components/auth/SessionProvider'
import { AuthorApplicationForm } from '@/components/author/AuthorApplicationForm'
import { useApplyAsAuthor, useMyAuthor } from '@/lib/authors/use-author'

export default function ApplyAsAuthorPage() {
  const { profile } = useSession()
  const router = useRouter()
  const myAuthor = useMyAuthor()
  const apply = useApplyAsAuthor()

  if (!profile) return null

  if (myAuthor.data?.author) {
    router.replace('/author')
    return null
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Become an author
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Apply to be listed in the Ahmedabad Authors directory. An admin reviews every application.
        </p>
      </div>

      <AuthorApplicationForm
        submitting={apply.isPending}
        onSubmit={(input) => {
          apply.mutate(input, {
            onSuccess: () => router.push('/author'),
          })
        }}
      />

      {apply.isError && <p className="text-sm text-accent">{(apply.error as Error).message}</p>}
    </div>
  )
}
