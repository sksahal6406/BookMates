'use client'

import { useState, type FormEvent } from 'react'
import type { Work } from '@prisma/client'
import { WORK_TYPE_LABELS, WORK_TYPE_OPTIONS } from '@/lib/authors/options'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

export function WorkForm({
  initial,
  onSubmit,
  onCancel,
  submitting,
}: {
  initial?: Work
  onSubmit: (formData: FormData) => void
  onCancel: () => void
  submitting: boolean
}) {
  const [type, setType] = useState(initial?.type ?? 'book')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [year, setYear] = useState(initial?.year ? String(initial.year) : '')
  const [externalUrl, setExternalUrl] = useState(initial?.externalUrl ?? '')
  const [cover, setCover] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!title.trim() || !externalUrl.trim()) {
      setError('Title and link are required.')
      return
    }

    const formData = new FormData()
    formData.set('type', type)
    formData.set('title', title)
    if (description) formData.set('description', description)
    if (year) formData.set('year', year)
    formData.set('externalUrl', externalUrl)
    if (cover) formData.set('cover', cover)

    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Type</span>
          <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as Work['type'])}>
            {WORK_TYPE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {WORK_TYPE_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Year</span>
          <input
            type="number"
            className={inputClass}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            min={1000}
            max={9999}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Title</span>
        <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Description</span>
        <textarea
          className={inputClass}
          rows={2}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Where to read or buy it</span>
        <input
          type="url"
          className={inputClass}
          value={externalUrl}
          onChange={(e) => setExternalUrl(e.target.value)}
          required
          placeholder="https://…"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">Cover (optional)</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setCover(e.target.files?.[0] ?? null)}
          className="block text-sm text-muted-foreground"
        />
      </label>

      {error && <p className="text-sm text-accent">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
        >
          {submitting ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
