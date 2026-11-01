'use client'

import { use, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Check,
  Coins,
  Info,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { useSession } from '@/components/auth/SessionProvider'
import { useUserLocation } from '@/hooks/use-user-location'
import { formatDistance } from '@/lib/geo/distance'
import { CONDITION_LABELS, type NearbyBook } from '@/lib/discover/types'
import { useMyTransactions, useRequestBorrow } from '@/lib/transactions/use-transactions'
import { BookReviews } from '@/components/reviews/BookReviews'
import { MIN_POINTS_TO_BORROW } from '@/lib/points/rules'
import { LocationGate } from '@/components/discover/LocationGate'
import { ManualLocationPicker } from '@/components/discover/ManualLocationPicker'

export default function BookDetailPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = use(params)
  const { profile } = useSession()
  const { location, status, error, requestDeviceLocation, setManualLocation } = useUserLocation()
  const [activePhoto, setActivePhoto] = useState(0)
  const [showPicker, setShowPicker] = useState(false)
  const requestBorrow = useRequestBorrow()
  const myTransactions = useMyTransactions('borrower')

  const query = useQuery({
    queryKey: ['book', bookId, location?.latitude, location?.longitude],
    enabled: location !== null,
    queryFn: async (): Promise<NearbyBook> => {
      const search = new URLSearchParams({
        lat: String(location!.latitude),
        lng: String(location!.longitude),
      })
      const res = await fetch(`/api/books/${bookId}?${search}`, { credentials: 'include' })
      if (!res.ok) throw new Error('Could not load this book')
      const { book } = await res.json()
      return book
    },
  })

  const book = query.data

  const borrowBlockedReason = (() => {
    if (!profile || !book) return null
    if (!profile.emailVerified) {
      return 'Verify your email before you request a book. Check your inbox for the link.'
    }
    if (profile.pointsBalance < MIN_POINTS_TO_BORROW) {
      return `You need at least ${MIN_POINTS_TO_BORROW} points to borrow. Your balance is ${profile.pointsBalance}.`
    }
    if (profile.pointsBalance < book.depositPoints) {
      return `This book holds a ${book.depositPoints.toLocaleString('en-IN')}-point deposit. Your balance is ${profile.pointsBalance.toLocaleString('en-IN')}.`
    }
    return null
  })()

  const activeRequest = book
    ? myTransactions.data?.transactions.find(
        (t) => t.book.id === book.id && ['requested', 'approved', 'borrowed'].includes(t.status)
      )
    : undefined

  return (
    <div className="space-y-6">
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to Discover
      </Link>

      {!location ? (
        // A visitor can land here directly (e.g. straight from signup, via
        // the public Find a Book map) without ever having gone through
        // Discover's own location gate — ask here too, instead of leaving
        // the query disabled forever.
        <>
          <LocationGate
            status={status}
            error={error}
            onUseDevice={requestDeviceLocation}
            onSetManually={() => setShowPicker(true)}
          />
          {showPicker && (
            <ManualLocationPicker
              onConfirm={(next, label) => {
                setManualLocation(next, label)
                setShowPicker(false)
              }}
              onCancel={() => setShowPicker(false)}
            />
          )}
        </>
      ) : query.isPending ? (
        <div className="grid gap-8 sm:grid-cols-[260px_1fr]">
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
          <div className="space-y-3">
            <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-20 w-full animate-pulse rounded bg-muted" />
          </div>
        </div>
      ) : query.isError || !book ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          We couldn&apos;t load this book. It may no longer be listed.
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-[260px_1fr]">
          <div className="space-y-3">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-muted">
              {book.photos[activePhoto] ? (
                <Image
                  src={book.photos[activePhoto]}
                  alt={book.title}
                  fill
                  sizes="260px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <BookOpen className="h-10 w-10" aria-hidden />
                </div>
              )}
            </div>

            {book.photos.length > 1 && (
              <div className="flex gap-2">
                {book.photos.map((photo, index) => (
                  <button
                    key={photo}
                    type="button"
                    onClick={() => setActivePhoto(index)}
                    aria-label={`Photo ${index + 1}`}
                    aria-current={index === activePhoto}
                    className={`relative h-14 w-11 overflow-hidden rounded-md ring-2 ${
                      index === activePhoto ? 'ring-primary' : 'ring-transparent'
                    }`}
                  >
                    <Image src={photo} alt="" fill sizes="44px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight text-foreground">
              {book.title}
            </h1>
            <p className="mt-1 text-muted-foreground">{book.author}</p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                {CONDITION_LABELS[book.condition]}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                {book.language}
              </span>
              {book.genre.map((genre) => (
                <span key={genre} className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                  {genre}
                </span>
              ))}
            </div>

            {book.description && (
              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {book.description}
              </p>
            )}

            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Coins className="h-3.5 w-3.5" aria-hidden />
                  Deposit
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold">
                  {book.depositPoints.toLocaleString('en-IN')}
                </dd>
                <p className="text-xs text-muted-foreground">refunded on return</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                  Borrow for
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold">
                  {book.maxBorrowDays} days
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  Distance
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold">
                  {formatDistance(book.distanceKm)}
                </dd>
                {book.areaLabel && (
                  <p className="text-xs text-muted-foreground">{book.areaLabel}</p>
                )}
              </div>
            </dl>

            <div className="mt-6 rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Owner
              </p>
              <div className="mt-2 flex items-center gap-3">
                {book.owner.avatarUrl ? (
                  <Image
                    src={book.owner.avatarUrl}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {(book.owner.name ?? 'R').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    {book.owner.name ?? 'BookMates reader'}
                    {book.owner.isVerified && (
                      <ShieldCheck className="h-4 w-4 text-secondary" aria-label="Verified" />
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {book.owner.ratingAvg !== null ? (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-current" aria-hidden />
                        {book.owner.ratingAvg.toFixed(1)} · {book.owner.ratingCount} ratings
                      </span>
                    ) : (
                      'No ratings yet'
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              {requestBorrow.isSuccess || activeRequest ? (
                <p className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/10 px-4 py-3 text-sm font-medium text-secondary">
                  <Check className="h-4 w-4" aria-hidden />
                  {activeRequest?.status === 'approved'
                    ? 'Request approved —'
                    : activeRequest?.status === 'borrowed'
                      ? 'Already borrowed —'
                      : 'Already requested —'}{' '}
                  <Link href="/borrowing" className="underline hover:no-underline">
                    view in My Borrowings
                  </Link>
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!!borrowBlockedReason || requestBorrow.isPending}
                    onClick={() => requestBorrow.mutate({ bookId: book.id })}
                    className="w-full rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50 sm:w-auto"
                  >
                    {requestBorrow.isPending ? 'Sending request…' : 'Request to borrow'}
                  </button>
                  {borrowBlockedReason && (
                    <p className="mt-2 text-sm text-primary">{borrowBlockedReason}</p>
                  )}
                  {requestBorrow.isError && (
                    <p className="mt-2 text-sm text-accent">
                      {requestBorrow.error instanceof Error
                        ? requestBorrow.error.message
                        : 'Could not send your request'}
                    </p>
                  )}
                </>
              )}
            </div>

            <p className="mt-6 flex items-start gap-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Distances and map pins are approximate. You and the owner agree on a pickup spot
              together once a request is approved — nobody&apos;s home address is shared.
            </p>
          </div>
        </div>
      )}

      {book && (
        <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <BookReviews bookId={book.id} ratingAvg={book.ratingAvg} ratingCount={book.ratingCount} />
        </div>
      )}
    </div>
  )
}
