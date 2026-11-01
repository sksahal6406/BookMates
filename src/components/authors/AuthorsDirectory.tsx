import Link from 'next/link'
import type { AuthorWithWorks } from '@/lib/api/authors'
import { AuthorCard } from '@/components/authors/AuthorCard'
import { DirectoryFilters } from '@/components/authors/DirectoryFilters'

export interface DirectoryFilterValues {
  q?: string
  language?: string
  genre?: string
  type?: string
  page?: number
}

/**
 * Filters + grid + pagination, shared by the public directory (/authors) and
 * the in-dashboard one (/browse-authors). `basePath` decides where filter
 * submits, pagination and author cards link — so each stays inside its own
 * layout.
 */
export function AuthorsDirectory({
  authors,
  hasMore,
  filters,
  basePath,
}: {
  authors: AuthorWithWorks[]
  hasMore: boolean
  filters: DirectoryFilterValues
  basePath: string
}) {
  const page = filters.page ?? 1

  return (
    <>
      <div className="mt-8">
        <DirectoryFilters
          q={filters.q}
          language={filters.language}
          genre={filters.genre}
          type={filters.type}
          basePath={basePath}
        />
      </div>

      {authors.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">No authors found</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Try a different search or filter — or{' '}
            <Link href="/author/apply" className="font-medium text-primary hover:text-accent">
              apply to be listed
            </Link>{' '}
            yourself.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {authors.map((author) => (
            <AuthorCard key={author.id} author={author} basePath={basePath} />
          ))}
        </div>
      )}

      {page > 1 || hasMore ? (
        <nav className="mt-10 flex items-center justify-between">
          {page > 1 ? (
            <Link
              href={buildPageHref(basePath, filters, page - 1)}
              className="text-sm font-medium text-primary hover:text-accent"
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link
              href={buildPageHref(basePath, filters, page + 1)}
              className="text-sm font-medium text-primary hover:text-accent"
            >
              Next →
            </Link>
          )}
        </nav>
      ) : null}
    </>
  )
}

function buildPageHref(basePath: string, filters: DirectoryFilterValues, page: number): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.language) params.set('language', filters.language)
  if (filters.genre) params.set('genre', filters.genre)
  if (filters.type) params.set('type', filters.type)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `${basePath}?${query}` : basePath
}
