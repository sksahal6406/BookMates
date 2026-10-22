'use client'

import { useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Book, BookCondition } from '@prisma/client'
import { CONDITION_LABELS } from '@/lib/discover/types'
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '@/lib/discover/options'
import { MAX_DEPOSIT_POINTS, MIN_DEPOSIT_POINTS } from '@/lib/points/rules'
import { MAX_BOOK_PHOTOS } from '@/lib/uploads/constants'
import { ManualLocationPicker } from '@/components/discover/ManualLocationPicker'
import { reverseGeocode } from '@/lib/geo/reverse-geocode'
import type { LatLng } from '@/lib/geo/distance'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

type Availability =
  | { type: 'always' }
  | { type: 'days'; days: string[] }
  | { type: 'appointment'; note?: string }

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-border bg-card text-muted-foreground hover:text-foreground'
  }`

function isAvailability(value: unknown): value is Availability {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    ['always', 'days', 'appointment'].includes((value as { type: unknown }).type as string)
  )
}

export function BookForm({
  initial,
  onSubmit,
  submitting,
  submitLabel,
}: {
  initial?: Book
  onSubmit: (formData: FormData) => void
  submitting: boolean
  submitLabel: string
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [author, setAuthor] = useState(initial?.author ?? '')
  const [genre, setGenre] = useState<string[]>(initial?.genre ?? [])
  const [language, setLanguage] = useState(initial?.language ?? LANGUAGE_OPTIONS[0])
  const [condition, setCondition] = useState<BookCondition>(initial?.condition ?? 'good')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [depositPoints, setDepositPoints] = useState(String(initial?.depositPoints ?? MIN_DEPOSIT_POINTS))
  const [depositError, setDepositError] = useState<string | null>(null)
  const depositOverflowedRef = useRef(false)
  const [maxBorrowDays, setMaxBorrowDays] = useState(String(initial?.maxBorrowDays ?? 14))
  const [availability, setAvailability] = useState<Availability>(
    isAvailability(initial?.availability) ? initial.availability : { type: 'always' }
  )
  const [existingPhotos, setExistingPhotos] = useState<string[]>(initial?.photos ?? [])
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [location, setLocation] = useState<LatLng | null>(
    initial ? { latitude: initial.latitude, longitude: initial.longitude } : null
  )
  const [areaLabel, setAreaLabel] = useState(initial?.areaLabel ?? '')
  const [resolvingPlace, setResolvingPlace] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [showPicker, setShowPicker] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleDepositChange(raw: string) {
    if (raw === '') {
      depositOverflowedRef.current = false
      setDepositPoints('')
      return
    }

    const num = Number(raw)
    if (Number.isNaN(num)) return

    if (num > MAX_DEPOSIT_POINTS) {
      depositOverflowedRef.current = true
      setDepositPoints(String(MAX_DEPOSIT_POINTS))
      return
    }

    depositOverflowedRef.current = false
    setDepositPoints(raw)
  }

  function handleDepositBlur() {
    setDepositError(
      depositOverflowedRef.current ? `Deposit cannot exceed ${MAX_DEPOSIT_POINTS} points.` : null
    )
  }

  function handlePhotosPicked(files: File[]) {
    const remaining = MAX_BOOK_PHOTOS - existingPhotos.length - newPhotos.length
    if (remaining <= 0) {
      setPhotoError(`You can only have up to ${MAX_BOOK_PHOTOS} photos. Remove one to add another.`)
      return
    }

    const accepted = files.slice(0, remaining)
    setNewPhotos((current) => [...current, ...accepted])
    setPhotoError(
      files.length > accepted.length
        ? `Only added ${accepted.length} of ${files.length} photos — up to ${MAX_BOOK_PHOTOS} photos total.`
        : null
    )
  }

  function toggleGenre(value: string) {
    setGenre((current) =>
      current.includes(value)
        ? current.filter((g) => g !== value)
        : current.length < 5
          ? [...current, value]
          : current
    )
  }

  function toggleDay(day: string) {
    setAvailability((current) => {
      if (current.type !== 'days') return { type: 'days', days: [day] }
      const days = current.days.includes(day)
        ? current.days.filter((d) => d !== day)
        : [...current.days, day]
      return { type: 'days', days }
    })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (genre.length === 0) {
      setError('Pick at least one genre.')
      return
    }
    if (!location) {
      setError('Set a location for this book.')
      return
    }
    if (availability.type === 'days' && availability.days.length === 0) {
      setError('Pick at least one available day.')
      return
    }

    const formData = new FormData()
    formData.set('title', title)
    formData.set('author', author)
    genre.forEach((g) => formData.append('genre', g))
    formData.set('language', language)
    formData.set('condition', condition)
    if (description) formData.set('description', description)
    formData.set('depositPoints', depositPoints)
    formData.set('maxBorrowDays', maxBorrowDays)
    formData.set('availability', JSON.stringify(availability))
    formData.set('latitude', String(location.latitude))
    formData.set('longitude', String(location.longitude))
    if (areaLabel) formData.set('areaLabel', areaLabel)
    formData.set('existingPhotos', JSON.stringify(existingPhotos))
    newPhotos.forEach((file) => formData.append('photos', file))

    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Title</span>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Author</span>
          <input
            className={inputClass}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
            maxLength={200}
          />
        </label>
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">Genre (up to 5)</span>
        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => toggleGenre(option)}
              aria-pressed={genre.includes(option)}
              className={chipClass(genre.includes(option))}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Language</span>
          <select className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Condition</span>
          <select
            className={inputClass}
            value={condition}
            onChange={(e) => setCondition(e.target.value as BookCondition)}
          >
            {(Object.keys(CONDITION_LABELS) as BookCondition[]).map((key) => (
              <option key={key} value={key}>
                {CONDITION_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Description</span>
        <textarea
          className={inputClass}
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Condition notes, edition, anything a borrower should know"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Deposit ({MIN_DEPOSIT_POINTS}–{MAX_DEPOSIT_POINTS} points)
          </span>
          <input
            type="number"
            min={MIN_DEPOSIT_POINTS}
            max={MAX_DEPOSIT_POINTS}
            inputMode="numeric"
            className={inputClass}
            value={depositPoints}
            onChange={(e) => handleDepositChange(e.target.value)}
            onBlur={handleDepositBlur}
            required
          />
          {depositError && <p className="mt-1 text-xs text-accent">{depositError}</p>}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Max borrow days</span>
          <input
            type="number"
            min={1}
            max={90}
            inputMode="numeric"
            className={inputClass}
            value={maxBorrowDays}
            onChange={(e) => setMaxBorrowDays(e.target.value)}
            required
          />
        </label>
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">Availability</span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['always', 'Always'],
              ['days', 'Specific days'],
              ['appointment', 'By appointment'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() =>
                setAvailability(
                  value === 'always'
                    ? { type: 'always' }
                    : value === 'days'
                      ? { type: 'days', days: availability.type === 'days' ? availability.days : [] }
                      : {
                          type: 'appointment',
                          note: availability.type === 'appointment' ? availability.note : undefined,
                        }
                )
              }
              aria-pressed={availability.type === value}
              className={chipClass(availability.type === value)}
            >
              {label}
            </button>
          ))}
        </div>

        {availability.type === 'days' && (
          <div className="mt-3 flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-pressed={availability.days.includes(day)}
                className={chipClass(availability.days.includes(day))}
              >
                {day}
              </button>
            ))}
          </div>
        )}

        {availability.type === 'appointment' && (
          <input
            className={`${inputClass} mt-3`}
            placeholder="Optional note (e.g. evenings after 6pm)"
            value={availability.note ?? ''}
            onChange={(e) => setAvailability({ type: 'appointment', note: e.target.value || undefined })}
          />
        )}
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">
          Photos ({existingPhotos.length + newPhotos.length}/{MAX_BOOK_PHOTOS})
        </span>
        <div className="flex flex-wrap gap-3">
          {existingPhotos.map((url) => (
            <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setExistingPhotos((current) => current.filter((p) => p !== url))}
                aria-label="Remove photo"
                className="absolute right-0.5 top-0.5 rounded-full bg-card/90 p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {newPhotos.map((file, index) => (
            <div key={index} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setNewPhotos((current) => current.filter((_, i) => i !== index))}
                aria-label="Remove photo"
                className="absolute right-0.5 top-0.5 rounded-full bg-card/90 p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {existingPhotos.length + newPhotos.length < MAX_BOOK_PHOTOS && (
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary hover:text-primary">
              Add
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handlePhotosPicked(Array.from(e.target.files ?? []))
                  e.target.value = ''
                }}
              />
            </label>
          )}
        </div>
        {photoError && <p className="mt-2 text-xs text-accent">{photoError}</p>}
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">Location</span>
        {location ? (
          <p className="text-sm text-foreground">
            {areaLabel ||
              (resolvingPlace
                ? 'Resolving address…'
                : `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`)}{' '}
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
            Set location
          </button>
        )}
      </div>

      {error && <p className="text-sm text-accent">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {submitting ? 'Saving…' : submitLabel}
      </button>

      {showPicker && (
        <ManualLocationPicker
          initial={location}
          onConfirm={(next, label) => {
            setLocation(next)
            setShowPicker(false)
            if (label) {
              setAreaLabel(label)
              return
            }
            setAreaLabel('')
            setResolvingPlace(true)
            reverseGeocode(next)
              .then((resolved) => {
                if (resolved) setAreaLabel(resolved)
              })
              .finally(() => setResolvingPlace(false))
          }}
          onCancel={() => setShowPicker(false)}
        />
      )}
    </form>
  )
}
