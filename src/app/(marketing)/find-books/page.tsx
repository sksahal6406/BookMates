import type { Metadata } from "next"
import { FindBooksClient } from "./FindBooksClient"
import { getPublicBookAreas, getPublicBooks } from "@/lib/api/public-books"

/** Cap on how many books get a JSON-LD ListItem / SSR card — keeps the
 * initial HTML payload bounded while still giving crawlers real content. */
const SSR_BOOK_LIMIT = 60

const DESCRIPTION =
  "Browse real books listed by readers across Ahmedabad on an interactive map — no sign-up needed to look. Found one you like? Sign up to borrow it."

export const metadata: Metadata = {
  title: "Find a Book",
  description: DESCRIPTION,
  alternates: {
    canonical: "/find-books",
  },
  openGraph: {
    title: "Find a Book | BookMates",
    description: DESCRIPTION,
    type: "website",
    url: "/find-books",
  },
  twitter: {
    card: "summary",
    title: "Find a Book | BookMates",
    description: DESCRIPTION,
  },
}

export default async function FindBooksPage() {
  // Fetched server-side (no bounds/area = citywide, up to MAX_CANDIDATE_ROWS)
  // so crawlers get real book data in the initial HTML instead of an empty
  // shell — the map itself only populates client-side via mapbox-gl.
  const [books, areas] = await Promise.all([getPublicBooks({}), getPublicBookAreas()])
  const initialBooks = books.slice(0, SSR_BOOK_LIMIT)

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Books available to borrow in Ahmedabad",
            url: `${appUrl}/find-books`,
            itemListElement: initialBooks.map((book, index) => ({
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "Book",
                name: book.title,
                inLanguage: book.language,
                ...(book.cover ? { image: book.cover } : {}),
              },
            })),
          }),
        }}
      />
      <FindBooksClient initialBooks={initialBooks} initialAreas={areas} />
    </>
  )
}
