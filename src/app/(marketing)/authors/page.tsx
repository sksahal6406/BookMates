import type { Metadata } from "next"
import Link from "next/link"
import { getPublicAuthors } from "@/lib/api/authors"
import { authorDirectoryQuerySchema } from "@/lib/authors/schema"
import { AuthorCard } from "@/components/authors/AuthorCard"
import { DirectoryFilters } from "@/components/authors/DirectoryFilters"

const DESCRIPTION =
  "Discover local authors in Ahmedabad — browse bios, works and where to read or buy them, and reach out directly through BookMates."

export const metadata: Metadata = {
  title: "Ahmedabad Authors",
  description: DESCRIPTION,
  alternates: {
    canonical: "/authors",
  },
  openGraph: {
    title: "Ahmedabad Authors | BookMates",
    description: DESCRIPTION,
    type: "website",
    url: "/authors",
  },
  twitter: {
    card: "summary",
    title: "Ahmedabad Authors | BookMates",
    description: DESCRIPTION,
  },
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export default async function AuthorsDirectoryPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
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

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Ahmedabad Authors",
            url: `${appUrl}/authors`,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: authors.map((author, index) => ({
                "@type": "ListItem",
                position: index + 1,
                url: `${appUrl}/authors/${author.slug}`,
                name: author.displayName,
              })),
            },
          }),
        }}
      />
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl font-semibold text-foreground sm:text-5xl">
          Ahmedabad Authors
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Local authors, poets and storytellers — their bios, their work, and where to read or buy it.
        </p>
      </header>

      <div className="mt-8">
        <DirectoryFilters q={filters.q} language={filters.language} genre={filters.genre} type={filters.type} />
      </div>

      {authors.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-foreground">No authors found</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Try a different search or filter — or{" "}
            <Link href="/author/apply" className="font-medium text-primary hover:text-accent">
              apply to be listed
            </Link>{" "}
            yourself.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {authors.map((author) => (
            <AuthorCard key={author.id} author={author} />
          ))}
        </div>
      )}

      {(filters.page ?? 1) > 1 || hasMore ? (
        <nav className="mt-10 flex items-center justify-between">
          {(filters.page ?? 1) > 1 ? (
            <Link
              href={buildPageHref(filters, (filters.page ?? 1) - 1)}
              className="text-sm font-medium text-primary hover:text-accent"
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link
              href={buildPageHref(filters, (filters.page ?? 1) + 1)}
              className="text-sm font-medium text-primary hover:text-accent"
            >
              Next →
            </Link>
          )}
        </nav>
      ) : null}
    </div>
  )
}

function buildPageHref(
  filters: { q?: string; language?: string; genre?: string; type?: string },
  page: number
): string {
  const params = new URLSearchParams()
  if (filters.q) params.set("q", filters.q)
  if (filters.language) params.set("language", filters.language)
  if (filters.genre) params.set("genre", filters.genre)
  if (filters.type) params.set("type", filters.type)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `/authors?${query}` : "/authors"
}
