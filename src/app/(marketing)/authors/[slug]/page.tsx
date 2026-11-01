import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getPublicAuthorBySlug } from "@/lib/api/authors"
import { getSessionUser } from "@/lib/auth/session"
import { AuthorDetail } from "@/components/authors/AuthorDetail"

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const author = await getPublicAuthorBySlug(slug)
  if (!author) return { title: "Author not found" }

  const description =
    author.bio?.slice(0, 160) ??
    `${author.displayName}'s author profile on BookMates — Ahmedabad Authors directory.`
  const title = `${author.displayName} | Ahmedabad Authors`
  const url = `/authors/${author.slug}`

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${author.displayName} | BookMates`,
      description,
      type: "profile",
      url,
      images: author.photo ? [{ url: author.photo }] : undefined,
    },
    twitter: {
      card: author.photo ? "summary_large_image" : "summary",
      title: `${author.displayName} | BookMates`,
      description,
      images: author.photo ? [author.photo] : undefined,
    },
  }
}

export default async function AuthorDetailPage({ params }: { params: Params }) {
  const { slug } = await params
  const author = await getPublicAuthorBySlug(slug)
  if (!author) notFound()

  const session = await getSessionUser()

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")
  const authorUrl = `${appUrl}/authors/${author.slug}`
  const links = Array.isArray(author.links) ? (author.links as { label: string; url: string }[]) : []

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: author.displayName,
            url: authorUrl,
            ...(author.photo ? { image: author.photo } : {}),
            ...(author.bio ? { description: author.bio } : {}),
            ...(author.area ? { address: author.area } : {}),
            ...(author.languages.length > 0 ? { knowsLanguage: author.languages } : {}),
            ...(links.length > 0 ? { sameAs: links.map((link) => link.url) } : {}),
            ...(author.works.length > 0
              ? {
                  workExample: author.works.map((work) => ({
                    "@type": "CreativeWork",
                    name: work.title,
                    ...(work.description ? { description: work.description } : {}),
                    ...(work.year ? { datePublished: String(work.year) } : {}),
                    ...(work.externalUrl ? { url: work.externalUrl } : {}),
                  })),
                }
              : {}),
          }),
        }}
      />
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <AuthorDetail author={author} isLoggedIn={Boolean(session)} />
    </div>
    </>
  )
}
