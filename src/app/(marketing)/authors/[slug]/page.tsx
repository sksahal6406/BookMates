import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getPublicAuthorBySlug } from "@/lib/api/authors"
import { getSessionUser } from "@/lib/auth/session"
import { ContactAuthorForm } from "@/components/authors/ContactAuthorForm"
import { WORK_TYPE_LABELS } from "@/lib/authors/options"

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const author = await getPublicAuthorBySlug(slug)
  if (!author) return { title: "Author not found | BookMates" }

  const description =
    author.bio?.slice(0, 160) ??
    `${author.displayName}'s author profile on BookMates — Ahmedabad Authors directory.`

  return {
    title: `${author.displayName} | Ahmedabad Authors | BookMates`,
    description,
  }
}

export default async function AuthorDetailPage({ params }: { params: Params }) {
  const { slug } = await params
  const author = await getPublicAuthorBySlug(slug)
  if (!author) notFound()

  const session = await getSessionUser()

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <header className="flex items-start gap-4">
        {author.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={author.photo} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary text-2xl font-semibold text-primary-foreground">
            {author.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
            {author.displayName}
          </h1>
          {author.area && <p className="mt-1 text-sm text-muted-foreground">{author.area}</p>}
        </div>
      </header>

      {author.bio && <p className="mt-6 whitespace-pre-wrap text-base text-foreground">{author.bio}</p>}

      {(author.languages.length > 0 || author.genres.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {[...author.languages, ...author.genres].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {Array.isArray(author.links) && author.links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {(author.links as { label: string; url: string }[]).map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-primary hover:text-accent"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}

      {author.works.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold text-foreground">Works</h2>
          <div className="mt-4 space-y-4">
            {author.works.map((work) => (
              <div key={work.id} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
                {work.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={work.cover} alt="" className="h-20 w-14 shrink-0 rounded-lg object-cover" />
                ) : null}
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {WORK_TYPE_LABELS[work.type]} {work.year ? `· ${work.year}` : ""}
                  </p>
                  <h3 className="font-display text-base font-semibold text-foreground">{work.title}</h3>
                  {work.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{work.description}</p>
                  )}
                  <a
                    href={work.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-primary hover:text-accent"
                  >
                    Read or buy →
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-foreground">Contact {author.displayName}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your message is relayed by BookMates — the author&apos;s email is never shared with you.
        </p>
        <div className="mt-4">
          <ContactAuthorForm
            authorId={author.id}
            isLoggedIn={Boolean(session)}
            works={author.works.map((w) => ({ id: w.id, title: w.title }))}
          />
        </div>
      </section>
    </div>
  )
}
