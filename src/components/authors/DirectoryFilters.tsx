import { GENRE_OPTIONS, LANGUAGE_OPTIONS, WORK_TYPE_LABELS, WORK_TYPE_OPTIONS } from '@/lib/authors/options'

const selectClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

/**
 * Plain GET form, no client JS — a full page navigation on submit keeps the
 * directory server-rendered and crawlable with real URLs per filter combo,
 * unlike Discover's client-only React Query filtering.
 */
export function DirectoryFilters({
  q,
  language,
  genre,
  type,
  basePath = '/authors',
}: {
  q?: string
  language?: string
  genre?: string
  type?: string
  basePath?: string
}) {
  return (
    <form action={basePath} method="get" className="grid gap-3 sm:grid-cols-4">
      <input
        type="text"
        name="q"
        defaultValue={q}
        placeholder="Search authors"
        className={`${selectClass} sm:col-span-2`}
      />
      <select name="language" defaultValue={language ?? ''} className={selectClass}>
        <option value="">Language</option>
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <select name="genre" defaultValue={genre ?? ''} className={selectClass}>
        <option value="">Genre</option>
        {GENRE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <select name="type" defaultValue={type ?? ''} className={`${selectClass} sm:col-span-2`}>
        <option value="">Type of Work</option>
        {WORK_TYPE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {WORK_TYPE_LABELS[option]}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent sm:col-span-2"
      >
        Search
      </button>
    </form>
  )
}
