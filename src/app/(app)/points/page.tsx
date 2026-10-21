'use client'

import { AlertCircle, Coins } from 'lucide-react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { usePointsHistory } from '@/lib/points/use-points'
import { REASON_COPY, formatPoints, monthLabel } from '@/lib/points/labels'
import type { PointsHistoryEntry } from '@/lib/points/types'

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Runs of entries under their month heading, in the order the API returned them. */
function groupByMonth(entries: PointsHistoryEntry[]): { month: string; entries: PointsHistoryEntry[] }[] {
  const groups: { month: string; entries: PointsHistoryEntry[] }[] = []
  for (const entry of entries) {
    const month = monthLabel(entry.createdAt)
    const current = groups[groups.length - 1]
    if (current && current.month === month) {
      current.entries.push(entry)
    } else {
      groups.push({ month, entries: [entry] })
    }
  }
  return groups
}

function StatCard({
  label,
  value,
  hint,
  emphasis,
}: {
  label: string
  value: number
  hint: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border p-3 sm:p-5 ${
        emphasis
          ? 'border-secondary bg-secondary text-secondary-foreground'
          : 'border-border bg-card text-foreground'
      }`}
    >
      <p className={`text-xs font-medium ${emphasis ? 'opacity-80' : 'text-muted-foreground'}`}>
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-semibold leading-tight sm:text-3xl">
        {value.toLocaleString('en-IN')}
      </p>
      <p className={`mt-1 hidden text-xs sm:block ${emphasis ? 'opacity-80' : 'text-muted-foreground'}`}>
        {hint}
      </p>
    </div>
  )
}

export default function PointsPage() {
  const query = usePointsHistory()
  const [historyRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' })

  // Every page carries a summary; the first one is the one we show, so the
  // cards don't shift as more history loads.
  const summary = query.data?.pages[0]?.summary
  const entries = query.data?.pages.flatMap((page) => page.entries) ?? []
  const groups = groupByMonth(entries)

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Points &amp; History
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your balance, held deposits and every point earned or spent.
        </p>
      </header>

      {query.isError ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            {query.error instanceof Error ? query.error.message : 'We couldn’t load your points.'}
          </p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {summary ? (
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <StatCard
                label="Available"
                value={summary.available}
                hint="Ready to spend on a deposit"
                emphasis
              />
              <StatCard
                label="On hold"
                value={summary.onHold}
                hint="Deposits on books you have out"
              />
              <StatCard
                label="Lifetime earned"
                value={summary.lifetimeEarned}
                hint="Bonuses from lending and on-time returns"
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          )}

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">History</h2>

            {query.isPending ? (
              <div className="mt-4 space-y-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
                <Coins className="mx-auto h-6 w-6 text-primary" aria-hidden />
                <h3 className="mt-3 font-display text-lg font-semibold text-foreground">
                  Nothing here yet
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                  Borrow a book or lend one of yours, and every point that moves will show up here.
                </p>
              </div>
            ) : (
              <div ref={historyRef} className="mt-4 space-y-6">
                {groups.map((group) => (
                  <div key={group.month}>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {group.month}
                    </p>
                    <ul className="mt-2 rounded-2xl border border-border bg-card px-4">
                      {group.entries.map((entry) => {
                        const copy = REASON_COPY[entry.reason]
                        return (
                          <li
                            key={entry.id}
                            className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-0"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground">{copy.label}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {entry.book ? `${copy.detail} · ${entry.book.title}` : copy.detail}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p
                                className={`font-display text-base font-semibold ${
                                  entry.amount < 0 ? 'text-accent' : 'text-secondary'
                                }`}
                              >
                                {formatPoints(entry.amount)}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {formatDay(entry.createdAt)}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}

                {query.hasNextPage && (
                  <button
                    type="button"
                    onClick={() => query.fetchNextPage()}
                    disabled={query.isFetchingNextPage}
                    className="w-full rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
                  >
                    {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
