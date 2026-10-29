'use client'

import { useState, type FormEvent } from 'react'
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '@/lib/authors/options'
import { MAX_GENRES, MAX_LANGUAGES } from '@/lib/authors/schema'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

const chipClass = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition-colors ${
    active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-border bg-card text-muted-foreground hover:text-foreground'
  }`

export function AuthorApplicationForm({
  onSubmit,
  submitting,
}: {
  onSubmit: (input: {
    displayName: string
    bio?: string
    area?: string
    languages: string[]
    genres: string[]
    links: { label: string; url: string }[]
  }) => void
  submitting: boolean
}) {
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [area, setArea] = useState('')
  const [languages, setLanguages] = useState<string[]>([])
  const [genres, setGenres] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  function toggle(list: string[], setList: (v: string[]) => void, value: string, max: number) {
    setList(
      list.includes(value) ? list.filter((v) => v !== value) : list.length < max ? [...list, value] : list
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!displayName.trim()) {
      setError('Your name is required.')
      return
    }

    onSubmit({
      displayName: displayName.trim(),
      bio: bio.trim() || undefined,
      area: area.trim() || undefined,
      languages,
      genres,
      links: [],
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Name</span>
        <input
          className={inputClass}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
          maxLength={100}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Bio</span>
        <textarea
          className={inputClass}
          rows={4}
          maxLength={2000}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell readers about yourself and your writing"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Area</span>
        <input
          className={inputClass}
          value={area}
          onChange={(e) => setArea(e.target.value)}
          maxLength={120}
          placeholder="e.g. Navrangpura, Ahmedabad"
        />
      </label>

      <div>
        <span className="mb-2 block text-xs font-medium text-muted-foreground">
          Languages you write in (up to {MAX_LANGUAGES})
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
        <span className="mb-2 block text-xs font-medium text-muted-foreground">
          Genres (up to {MAX_GENRES})
        </span>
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

      {error && <p className="text-sm text-accent">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : 'Submit application'}
      </button>
    </form>
  )
}
