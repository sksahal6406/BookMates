'use client'

import { useRef, useState } from 'react'
import { BookOpen, Camera, Check, Copy, Library, MapPin, Pencil, ShieldCheck, Star, Users, X } from 'lucide-react'
import { useSession } from '@/components/auth/SessionProvider'
import { useUserLocation } from '@/hooks/use-user-location'
import { ManualLocationPicker } from '@/components/discover/ManualLocationPicker'
import { REFERRAL_POINTS } from '@/lib/referral/rules'

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30'

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

export default function ProfilePage() {
  const { profile, refreshProfile } = useSession()
  const { areaLabel, setManualLocation } = useUserLocation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  if (!profile) return null

  const referralLink = `${APP_URL}/auth/signup?ref=${profile.referralCode}`

  const avatarPreview = avatarFile
    ? URL.createObjectURL(avatarFile)
    : removeAvatar
      ? null
      : profile.avatarUrl
  const initial = (profile.name || profile.email).charAt(0).toUpperCase()

  function startEditing() {
    setName(profile?.name ?? '')
    setBio(profile?.bio ?? '')
    setAvatarFile(null)
    setRemoveAvatar(false)
    setError(null)
    setEditing(true)
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.set('name', name)
      formData.set('bio', bio)
      if (avatarFile) formData.set('avatar', avatarFile)
      if (removeAvatar && !avatarFile) formData.set('removeAvatar', 'true')

      const res = await fetch('/api/profile', { method: 'PATCH', credentials: 'include', body: formData })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error ?? 'Could not save your profile')
      }
      await refreshProfile()
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile')
    } finally {
      setSaving(false)
    }
  }

  const stats = [
    { label: 'Books lent', value: profile.totalLent, icon: Library },
    { label: 'Books borrowed', value: profile.totalBorrowed, icon: BookOpen },
    {
      label: 'Rating',
      value: profile.ratingAvg ? `${profile.ratingAvg.toFixed(1)} (${profile.ratingCount})` : '—',
      icon: Star,
    },
  ]

  return (
    <div className="max-w-2xl space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Member since{' '}
          {new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        </p>
      </header>

      <div className="flex items-start gap-5 rounded-2xl border border-border bg-card p-6">
        <div className="relative shrink-0">
          <div className="relative h-20 w-20 overflow-hidden rounded-full bg-primary">
            {avatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-primary-foreground">
                {initial}
              </div>
            )}
          </div>
          {editing && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change photo"
                className="absolute -bottom-1 -right-1 rounded-full bg-primary p-1.5 text-primary-foreground shadow"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    setAvatarFile(file)
                    setRemoveAvatar(false)
                  }
                  e.target.value = ''
                }}
              />
            </>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          {editing ? (
            <>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Name</span>
                <input
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Bio</span>
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell other readers a bit about yourself"
                />
              </label>
              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarFile(null)
                    setRemoveAvatar(true)
                  }}
                  className="text-sm font-medium text-accent hover:underline"
                >
                  Remove photo
                </button>
              )}
              {error && <p className="text-sm text-accent">{error}</p>}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent disabled:opacity-50"
                >
                  <Check className="h-4 w-4" aria-hidden />
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" aria-hidden />
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  {profile.name || 'Add your name'}
                </h2>
                {profile.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-medium text-secondary">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
              <p className="text-sm text-foreground">
                {profile.bio || <span className="text-muted-foreground">No bio yet.</span>}
              </p>
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-accent"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
                Edit profile
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-3 sm:p-5">
            <Icon className="h-4 w-4 text-primary sm:h-5 sm:w-5" aria-hidden />
            <p className="mt-2 font-display text-xl font-semibold text-foreground sm:mt-3 sm:text-3xl">
              {value}
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold text-foreground">Location</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Used to show your books to nearby readers on Discover — your exact location is never shared,
          only a nearby area.
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-foreground">
          <MapPin className="h-4 w-4 text-primary" aria-hidden />
          {areaLabel || 'Not set'}
          <button
            type="button"
            onClick={() => setShowPicker(true)}
            className="font-medium text-primary hover:text-accent"
          >
            Change
          </button>
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display flex items-center gap-1.5 text-lg font-semibold text-foreground">
          <Users className="h-4 w-4 text-primary" aria-hidden />
          Invite friends
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Share your link — you both get {REFERRAL_POINTS} points once they list their first book.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <input
            readOnly
            value={referralLink}
            onFocus={(e) => e.target.select()}
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard
                .writeText(referralLink)
                .then(() => {
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2000)
                })
                .catch(() => {})
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-secondary" aria-hidden />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {showPicker && (
        <ManualLocationPicker
          initial={
            profile.latitude !== null && profile.longitude !== null
              ? { latitude: profile.latitude, longitude: profile.longitude }
              : null
          }
          onConfirm={(next, label) => {
            setManualLocation(next, label)
            setShowPicker(false)
          }}
          onCancel={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}
