import type { Metadata } from "next"
import { getPublicAuthors } from "@/lib/api/authors"
import { authorDirectoryQuerySchema } from "@/lib/authors/schema"
import { AuthorsDirectory } from "@/components/authors/AuthorsDirectory"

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

      <AuthorsDirectory authors={authors} hasMore={hasMore} filters={filters} basePath="/authors" />
    </div>
  )
}
