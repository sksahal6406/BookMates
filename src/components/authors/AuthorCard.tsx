import Link from 'next/link'
import type { Author, Work } from '@prisma/client'

export function AuthorCard({
  author,
  basePath = '/authors',
}: {
  author: Author & { works: Work[] }
  basePath?: string
}) {
  return (
    <Link
      href={`${basePath}/${author.slug}`}
      className="block rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"
    >
      <div className="flex items-center gap-3">
        {author.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={author.photo} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground">
            {author.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold text-foreground">
            {author.displayName}
          </h3>
          {author.area && <p className="truncate text-xs text-muted-foreground">{author.area}</p>}
        </div>
      </div>

      {author.bio && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{author.bio}</p>}

      {author.genres.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {author.genres.slice(0, 3).map((genre) => (
            <span
              key={genre}
              className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {genre}
            </span>
          ))}
        </div>
      )}

      <p className="mt-3 text-xs text-muted-foreground">
        {author.works.length} {author.works.length === 1 ? 'work' : 'works'}
      </p>
    </Link>
  )
}
