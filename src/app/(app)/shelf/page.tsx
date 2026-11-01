'use client'

import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, Feather, Library, Star } from 'lucide-react'
import { useSession } from '@/components/auth/SessionProvider'

export default function ShelfPage() {
  const { profile } = useSession()
  if (!profile) return null

  const firstName = profile.name?.split(' ')[0] || 'there'
  const stats = [
    { label: 'Books lent', value: profile.totalLent, icon: Library },
    { label: 'Books borrowed', value: profile.totalBorrowed, icon: BookOpen },
    {
      label: 'Rating',
      value: profile.ratingAvg ? profile.ratingAvg.toFixed(1) : '—',
      icon: Star,
    },
  ]

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-2 text-muted-foreground">Here&apos;s what&apos;s happening on your shelf.</p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-3 sm:p-5">
            <Icon className="h-4 w-4 text-primary sm:h-5 sm:w-5" aria-hidden />
            <p className="mt-2 font-display text-xl font-semibold sm:mt-3 sm:text-3xl">{value}</p>
            <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/discover"
          className="group rounded-2xl bg-ink p-6 text-ink-foreground transition-opacity hover:opacity-95"
        >
          <Compass className="h-6 w-6" aria-hidden />
          <h2 className="mt-4 font-display text-xl font-semibold">Discover books nearby</h2>
          <p className="mt-1 text-sm opacity-80">Borrow from readers around you with refundable points.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium">
            Browse <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <Link
          href="/my-books"
          className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:bg-muted"
        >
          <Library className="h-6 w-6 text-primary" aria-hidden />
          <h2 className="mt-4 font-display text-xl font-semibold">List a book</h2>
          <p className="mt-1 text-sm text-muted-foreground">Earn lending points while your books find new readers.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
            Add a book <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <Link
          href="/browse-authors"
          className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:bg-muted sm:col-span-2"
        >
          <Feather className="h-6 w-6 text-primary" aria-hidden />
          <h2 className="mt-4 font-display text-xl font-semibold">Meet Ahmedabad authors</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse local authors, poets and storytellers — and reach out to them directly.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
            Browse authors <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-xl font-semibold text-foreground">How BookMates works</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          {[
            {
              step: '1',
              title: 'List your books',
              body: "Add books you're done reading. Set a refundable points deposit — no cash changes hands.",
            },
            {
              step: '2',
              title: 'Borrow nearby',
              body: 'Browse Discover, request a book, and pay its deposit in points — refunded in full when you return it.',
            },
            {
              step: '3',
              title: 'Return on time, earn more',
              body: 'On-time returns get a bonus on top of the refund, and lending a book earns the owner points too.',
            },
          ].map(({ step, title, body }) => (
            <div key={step}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {step}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
