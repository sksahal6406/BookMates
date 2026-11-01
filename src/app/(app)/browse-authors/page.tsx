import type { Metadata } from 'next'
import { getPublicAuthors } from '@/lib/api/authors'
import { authorDirectoryQuerySchema } from '@/lib/authors/schema'
import { AuthorsDirectory } from '@/components/authors/AuthorsDirectory'

// The crawlable directory lives at /authors; this is the signed-in, in-dashboard view of it.
export const metadata: Metadata = {
  title: 'Browse Authors',
  robots: { index: false },
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export default async function BrowseAuthorsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams
  const parsed = authorDirectoryQuerySchema.safeParse({
    q: raw.q,
    language: raw.language,
    genre: raw.genre,
    type: raw.type,
    page: raw.page,
  })
  const filters = parsed.success ? parsed.data : { page: 1 }

  const { authors, hasMore } = await getPublicAuthors(filters)

  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Ahmedabad Authors
        </h1>
        <p className="mt-2 text-muted-foreground">
          Local authors, poets and storytellers — their bios, their work, and where to read or buy it.
        </p>
      </header>

      <AuthorsDirectory
        authors={authors}
        hasMore={hasMore}
        filters={filters}
        basePath="/browse-authors"
      />
    </div>
  )
}
