import Link from 'next/link'
import { BookX } from 'lucide-react'

/**
 * The actual 404 content, with no shell of its own. Kept separate from
 * src/app/not-found.tsx so a route-group-level not-found.tsx (e.g.
 * (marketing)/not-found.tsx) can reuse it without double-wrapping
 * MarketingShell — that layout is already mounted for anything under it.
 */
export function NotFoundContent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="max-w-md">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <BookX className="h-7 w-7 text-primary" aria-hidden />
        </div>

        <p className="mt-6 font-display text-6xl font-semibold text-foreground">404</p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-foreground sm:text-3xl">
          This page wandered off the shelf
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          We couldn&apos;t find what you were looking for. It may have been moved, borrowed, or never existed.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-accent transition-colors"
          >
            Back to home
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            Contact us
          </Link>
        </div>
      </div>
    </div>
  )
}
