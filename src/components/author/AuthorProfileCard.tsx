import { Pencil } from 'lucide-react'
import type { Author } from '@prisma/client'

/** Read-only preview of the approved profile, in the same shape as the
 * public AuthorCard (src/components/authors/AuthorCard.tsx) — so an author
 * sees what readers see, with an explicit "Edit profile" action instead of
 * an always-open form. */
export function AuthorProfileCard({ author, onEdit }: { author: Author; onEdit: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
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

        <button
          type="button"
          onClick={onEdit}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Edit profile
        </button>
      </div>

      {author.bio && <p className="mt-3 text-sm text-muted-foreground">{author.bio}</p>}

      {(author.languages.length > 0 || author.genres.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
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
    </div>
  )
}
