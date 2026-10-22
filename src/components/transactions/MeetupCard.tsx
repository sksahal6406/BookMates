'use client'

import { useState } from 'react'
import { MapPin } from 'lucide-react'
import type { PublicTransaction } from '@/lib/transactions/types'
import { useProposeMeetup, useRespondToMeetup } from '@/lib/transactions/use-transactions'
import { ManualLocationPicker } from '@/components/discover/ManualLocationPicker'
import { reverseGeocode } from '@/lib/geo/reverse-geocode'
import type { LatLng } from '@/lib/geo/distance'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

function formatMeetupTime(iso: Date | string | null): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Shown on an `approved` transaction — proposes, shows, or responds to the agreed pickup spot. */
export function MeetupCard({
  transaction,
  viewerId,
}: {
  transaction: PublicTransaction
  viewerId: string
}) {
  const proposeMeetup = useProposeMeetup()
  const respondToMeetup = useRespondToMeetup()

  const [showForm, setShowForm] = useState(false)
  const [place, setPlace] = useState('')
  const [location, setLocation] = useState<LatLng | null>(null)
  const [showPicker, setShowPicker] = useState(false)
  const [at, setAt] = useState('')
  const [note, setNote] = useState('')
  const [resolvingPlace, setResolvingPlace] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (transaction.status !== 'approved') return null

  const isProposer = transaction.meetupProposedById === viewerId
  const isPending = transaction.meetupStatus === 'proposed'
  const isAccepted = transaction.meetupStatus === 'accepted'

  if (isAccepted) {
    return (
      <div className="rounded-xl border border-secondary/30 bg-secondary/10 p-4">
        <p className="text-sm font-medium text-secondary">Meetup confirmed</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground">
          <MapPin className="h-4 w-4" aria-hidden />
          {transaction.meetupPlace}
        </p>
        {transaction.meetupAt && (
          <p className="mt-1 text-sm text-muted-foreground">{formatMeetupTime(transaction.meetupAt)}</p>
        )}
        {transaction.meetupNote && (
          <p className="mt-1 text-sm text-muted-foreground">{transaction.meetupNote}</p>
        )}
      </div>
    )
  }

  if (isPending && isProposer) {
    return (
      <div className="rounded-xl border border-border bg-muted/50 p-4">
        <p className="text-sm font-medium text-foreground">You proposed a meetup</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground">
          <MapPin className="h-4 w-4" aria-hidden />
          {transaction.meetupPlace}
        </p>
        {transaction.meetupAt && (
          <p className="mt-1 text-sm text-muted-foreground">{formatMeetupTime(transaction.meetupAt)}</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Waiting for a response.</p>
      </div>
    )
  }

  if (isPending && !isProposer && !showForm) {
    return (
      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium text-foreground">Proposed meetup</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground">
          <MapPin className="h-4 w-4" aria-hidden />
          {transaction.meetupPlace}
        </p>
        {transaction.meetupAt && (
          <p className="mt-1 text-sm text-muted-foreground">{formatMeetupTime(transaction.meetupAt)}</p>
        )}
        {transaction.meetupNote && (
          <p className="mt-1 text-sm text-muted-foreground">{transaction.meetupNote}</p>
        )}
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setError(null)
              respondToMeetup.mutate(
                { transactionId: transaction.id, action: 'accept' },
                { onError: (err) => setError(err instanceof Error ? err.message : 'Could not accept') }
              )
            }}
            disabled={respondToMeetup.isPending}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            Counter with a different spot
          </button>
        </div>
      </div>
    )
  }

  // No live proposal, the last one was declined, or you're countering one.
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm font-medium text-foreground">
        {transaction.meetupStatus === 'declined'
          ? 'Previous spot was declined — propose another'
          : 'Propose a meetup spot'}
      </p>

      <div className="mt-3 space-y-3">
        <div>
          {location ? (
            <p className="flex items-center gap-1.5 text-sm text-foreground">
              <MapPin className="h-4 w-4 text-primary" aria-hidden />
              {resolvingPlace
                ? 'Looking up area…'
                : place || `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`}
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="font-medium text-primary hover:text-accent"
              >
                Change
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Pick a spot on the map
            </button>
          )}
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Place name</span>
          <input
            className={inputClass}
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="e.g. Navrangpura metro station"
            maxLength={200}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Date &amp; time (optional)
          </span>
          <input
            type="datetime-local"
            className={inputClass}
            value={at}
            onChange={(e) => setAt(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Note (optional)</span>
          <input
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. I'll be near the entrance"
            maxLength={300}
          />
        </label>

        {error && <p className="text-sm text-accent">{error}</p>}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!location || !place || proposeMeetup.isPending}
            onClick={() => {
              if (!location) return
              setError(null)
              proposeMeetup.mutate(
                {
                  transactionId: transaction.id,
                  place,
                  latitude: location.latitude,
                  longitude: location.longitude,
                  at: at ? new Date(at).toISOString() : undefined,
                  note: note || undefined,
                },
                {
                  onSuccess: () => setShowForm(false),
                  onError: (err) =>
                    setError(err instanceof Error ? err.message : 'Could not send proposal'),
                }
              )
            }}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
          >
            {proposeMeetup.isPending ? 'Sending…' : 'Propose'}
          </button>
          {showForm && (
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {showPicker && (
        <ManualLocationPicker
          initial={location}
          onConfirm={(next, label) => {
            setLocation(next)
            setShowPicker(false)
            if (label) {
              setPlace((current) => current || label)
              return
            }
            setResolvingPlace(true)
            reverseGeocode(next)
              .then((resolved) => {
                if (resolved) setPlace((current) => current || resolved)
              })
              .finally(() => setResolvingPlace(false))
          }}
          onCancel={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}
