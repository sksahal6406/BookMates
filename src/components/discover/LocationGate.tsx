'use client'

import { Loader2, MapPin, Navigation } from 'lucide-react'

export function LocationGate({
  status,
  error,
  onUseDevice,
  onSetManually,
}: {
  status: 'unknown' | 'locating' | 'ready' | 'error'
  error: string | null
  onUseDevice: () => void
  onSetManually: () => void
}) {
  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
        <MapPin className="h-6 w-6 text-primary" aria-hidden />
      </div>

      <h2 className="mt-4 font-display text-2xl font-semibold text-foreground">
        Where should we look?
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        ShelfShare shows books from readers within walking or riding distance. We use your
        location only to measure distance — we never show your exact spot to anyone else.
      </p>

      {error && (
        <p role="alert" className="mx-auto mt-4 max-w-md text-sm text-primary">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onUseDevice}
          disabled={status === 'locating'}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-60"
        >
          {status === 'locating' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Navigation className="h-4 w-4" aria-hidden />
          )}
          {status === 'locating' ? 'Finding you…' : 'Use my current location'}
        </button>

        <button
          type="button"
          onClick={onSetManually}
          className="text-sm font-medium text-primary hover:text-accent"
        >
          Set my area on a map
        </button>
      </div>
    </div>
  )
}
