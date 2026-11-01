'use client'

import { useState, type FormEvent } from 'react'
import type { Author } from '@prisma/client'
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '@/lib/authors/options'
import { MAX_GENRES, MAX_LANGUAGES } from '@/lib/authors/schema'
import { useUpdateAuthorProfile } from '@/lib/authors/use-author'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-border bg-card text-muted-foreground hover:text-foreground'
  }`

export function AuthorProfileEditor({
  author,
  onSaved,
  onCancel,
}: {
  author: Author
  /** Called after a successful save — the dashboard uses this to switch back to the read-only card. */
  onSaved?: () => void
  /** Only shown when provided — lets the caller dismiss the form without saving (e.g. back to the card). */
  onCancel?: () => void
}) {
  const [displayName, setDisplayName] = useState(author.displayName)
  const [bio, setBio] = useState(author.bio ?? '')
  const [area, setArea] = useState(author.area ?? '')
  const [languages, setLanguages] = useState<string[]>(author.languages)
  const [genres, setGenres] = useState<string[]>(author.genres)
  const [photo, setPhoto] = useState<File | null>(null)
  const [saved, setSaved] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const update = useUpdateAuthorProfile()

  function toggle(list: string[], setList: (v: string[]) => void, value: string, max: number) {
    setList(
      list.includes(value) ? list.filter((v) => v !== value) : list.length < max ? [...list, value] : list
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)

    if (!displayName.trim()) {
      setNameError('Your name is required.')
      return
    }
    setNameError(null)

    const formData = new FormData()
    formData.set('displayName', displayName)
    formData.set('bio', bio)
    formData.set('area', area)
    languages.forEach((l) => formData.append('languages', l))
    genres.forEach((g) => formData.append('genres', g))
    if (photo) formData.set('photo', photo)

    update.mutate(formData, {
      onSuccess: () => {
        setSaved(true)
        onSaved?.()
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-border bg-card p-5">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Name</span>
        <input
          className={inputClass}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={100}
          required
        />
        {nameError && <span className="mt-1 block text-sm text-accent">{nameError}</span>}
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Bio</span>
        <textarea className={inputClass} rows={4} maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Area</span>
        <input className={inputClass} value={area} onChange={(e) => setArea(e.target.value)} maxLength={120} />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Photo</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          className="block text-sm text-muted-foreground"
        />
      </label>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">
          Languages (up to {MAX_LANGUAGES})
        </span>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => toggle(languages, setLanguages, option, MAX_LANGUAGES)}
              aria-pressed={languages.includes(option)}
              className={chipClass(languages.includes(option))}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">Genres (up to {MAX_GENRES})</span>
        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => toggle(genres, setGenres, option, MAX_GENRES)}
              aria-pressed={genres.includes(option)}
              className={chipClass(genres.includes(option))}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {update.isError && <p className="text-sm text-accent">{(update.error as Error).message}</p>}
      {saved && !update.isError && <p className="text-sm text-secondary">Saved.</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={update.isPending}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
        >
          {update.isPending ? 'Saving…' : 'Save changes'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
