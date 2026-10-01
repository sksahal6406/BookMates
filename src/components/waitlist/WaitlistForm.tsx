'use client'

import { useState } from 'react'

const CITY_OPTIONS = ['Ahmedabad', 'Vadodara', 'Anand', 'Other']

export function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [otherCity, setOtherCity] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [alreadyJoined, setAlreadyJoined] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const resolvedCity = city === 'Other' ? otherCity.trim() : city
    if (city === 'Other' && !resolvedCity) {
      setError('Please tell us your city')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name: name || undefined,
          city: resolvedCity || undefined,
          source: 'instagram',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')

      setAlreadyJoined(Boolean(data.alreadyJoined))
      setDone(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-secondary/5 px-6 py-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-display text-xl text-foreground">
          {alreadyJoined ? "You're already on the waitlist!" : "You're on the list!"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {alreadyJoined
            ? "We've already got your spot saved — no need to sign up twice."
            : "Check your email (and your spam folder, just in case) — we'll let you know as soon as you can join."}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-3">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <input
        type="text"
        name="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name (optional)"
        disabled={loading}
        className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-base placeholder:text-muted-foreground"
      />

      <input
        type="email"
        name="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        disabled={loading}
        className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-base placeholder:text-muted-foreground"
      />

      <select
        name="city"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        disabled={loading}
        className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-base text-foreground"
      >
        <option value="">Your city (optional)</option>
        {CITY_OPTIONS.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>

      {city === 'Other' && (
        <input
          type="text"
          name="otherCity"
          required
          value={otherCity}
          onChange={(e) => setOtherCity(e.target.value)}
          placeholder="Tell us your city"
          disabled={loading}
          className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-base placeholder:text-muted-foreground"
        />
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full px-7 py-3.5 bg-primary text-primary-foreground rounded-full font-medium hover:bg-accent focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Joining...' : 'Join waitlist'}
      </button>
    </form>
  )
}
