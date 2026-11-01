'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { useToast } from '@/hooks/use-toast'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { useSession } from '@/components/auth/SessionProvider'

// Carries a `?ref=CODE` link across the two-step OTP flow and page refreshes
// — the code is only consumed server-side once, at account creation.
const REFERRAL_STORAGE_KEY = 'bookmates:referralCode'

function readInitialReferralCode(searchParams: ReturnType<typeof useSearchParams>): string {
  const fromUrl = searchParams.get('ref')
  try {
    if (fromUrl) {
      window.localStorage.setItem(REFERRAL_STORAGE_KEY, fromUrl)
      return fromUrl
    }
    return window.localStorage.getItem(REFERRAL_STORAGE_KEY) ?? ''
  } catch {
    return fromUrl ?? ''
  }
}

/**
 * Optional, collapsed by default — most signups arrive via a `?ref=` link
 * and never need to see this. Pre-filled and left expanded when a code was
 * already captured from the URL/localStorage, both as visible confirmation
 * it was picked up and so it stays editable (e.g. a wrong/stale one).
 */
function ReferralCodeField({
  value,
  onChange,
  expanded,
  onExpand,
  disabled,
  idPrefix,
}: {
  value: string
  onChange: (value: string) => void
  expanded: boolean
  onExpand: () => void
  disabled: boolean
  idPrefix: string
}) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle')
  const [referrerName, setReferrerName] = useState<string | null>(null)

  // Debounced check against /api/referral/validate — tells the user before
  // they submit whether a typed code is real, without ever blocking signup
  // on it (an unrecognized code still just means no referral gets attached).
  useEffect(() => {
    if (!expanded) return
    const trimmed = value.trim()
    if (!trimmed) return // render guard below hides stale status while empty

    const controller = new AbortController()
    const timer = setTimeout(() => {
      setStatus('checking')
      fetch(`/api/referral/validate?code=${encodeURIComponent(trimmed)}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data: { valid: boolean; referrerName?: string | null }) => {
          setStatus(data.valid ? 'valid' : 'invalid')
          setReferrerName(data.valid ? data.referrerName ?? null : null)
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') setStatus('idle')
        })
    }, 450)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [value, expanded])

  const trimmedValue = value.trim()

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onExpand}
        className="text-sm font-medium text-primary hover:text-accent"
      >
        Have a referral code?
      </button>
    )
  }

  return (
    <div>
      <label htmlFor={`${idPrefix}-referral`} className="block text-sm font-medium text-foreground mb-1.5">
        Referral code <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <input
        id={`${idPrefix}-referral`}
        name="referralCode"
        type="text"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground tracking-wider"
        placeholder="e.g. 8M8JW7ZW"
        maxLength={20}
        disabled={disabled}
      />
      {trimmedValue && status === 'checking' && (
        <p className="mt-1 text-xs text-muted-foreground">Checking…</p>
      )}
      {trimmedValue && status === 'valid' && (
        <p className="mt-1 text-xs text-secondary">
          ✓ {referrerName ? `Referred by ${referrerName}` : 'Valid code'} — you&apos;ll both earn points once you
          list your first book
        </p>
      )}
      {trimmedValue && status === 'invalid' && (
        <p className="mt-1 text-xs text-accent">
          We couldn&apos;t find that code — double check it, or leave it blank
        </p>
      )}
    </div>
  )
}

function SignupContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { addToast } = useToast()
  const { profile, loading: sessionLoading } = useSession()
  // Lets a logged-out visitor land back on a specific page after signing up
  // — e.g. the public Find a Book map's "Borrow this book" button.
  const redirectTo = searchParams.get('redirectTo') || '/shelf'

  // Already signed in — skip the signup form.
  useEffect(() => {
    if (!sessionLoading && profile) {
      router.replace(redirectTo)
    }
  }, [sessionLoading, profile, redirectTo, router])

  const [referralCode, setReferralCode] = useState(() => readInitialReferralCode(searchParams))
  const [showReferralField, setShowReferralField] = useState(referralCode.length > 0)

  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formRef] = useAutoAnimate<HTMLDivElement>({ duration: 250, easing: 'ease-out' })

  const switchMode = (next: 'password' | 'otp') => {
    setMode(next)
    setOtpStep('request')
    setError('')
    setCode('')
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      addToast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' })
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      addToast({ title: 'Error', description: 'Password must be at least 8 characters', variant: 'destructive' })
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, referralCode: referralCode || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Signup failed')

      try {
        window.localStorage.removeItem(REFERRAL_STORAGE_KEY)
      } catch {
        // ignore — best-effort cleanup only
      }
      addToast({
        title: 'Account created!',
        description: 'Check your email to verify your account',
        variant: 'success',
      })
      router.push(redirectTo)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Signup failed'
      setError(message)
      addToast({ title: 'Error', description: message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose: 'register' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to send code')

      setOtpStep('verify')
      addToast({ title: 'Code sent', description: 'Check your email for the 6-digit code', variant: 'success' })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send code'
      setError(message)
      addToast({ title: 'Error', description: message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, code, purpose: 'register', name, referralCode: referralCode || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Invalid or expired code')

      try {
        window.localStorage.removeItem(REFERRAL_STORAGE_KEY)
      } catch {
        // ignore — best-effort cleanup only
      }
      addToast({ title: 'Account created!', description: 'Welcome to BookMates', variant: 'success' })
      router.push(redirectTo)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid or expired code'
      setError(message)
      addToast({ title: 'Error', description: message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  if (sessionLoading || profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Link href="/" className="font-display text-xl font-semibold text-foreground">
            BookMates
          </Link>
          <h2 className="font-display mt-6 text-3xl font-semibold text-foreground">Create your account</h2>
          <p className="mt-2 text-muted-foreground">Join Ahmedabad&apos;s book sharing community</p>
        </div>

        <div className="bg-card py-8 px-6 rounded-3xl border border-border">
          <div className="mb-6">
            <div className="relative flex bg-muted rounded-xl p-1" role="radiogroup">
              <span
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-sm transition-transform duration-300 ease-out ${
                  mode === 'otp' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'password'}
                onClick={() => switchMode('password')}
                className={`relative z-10 flex-1 py-2 px-4 text-sm font-medium transition-colors ${
                  mode === 'password' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'otp'}
                onClick={() => switchMode('otp')}
                className={`relative z-10 flex-1 py-2 px-4 text-sm font-medium transition-colors ${
                  mode === 'otp' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Email code
              </button>
            </div>
          </div>

          <div ref={formRef}>

          {mode === 'password' ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1.5">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="John Doe"
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="you@example.com"
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">
                  Password
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="••••••••"
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-muted-foreground">At least 8 characters</p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-1.5">
                  Confirm password
                </label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="••••••••"
                  disabled={loading}
                />
              </div>

              <ReferralCodeField
                idPrefix="password"
                value={referralCode}
                onChange={setReferralCode}
                expanded={showReferralField}
                onExpand={() => setShowReferralField(true)}
                disabled={loading}
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-secondary text-secondary-foreground rounded-full font-medium hover:bg-secondary/90 focus:ring-2 focus:ring-secondary focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating account...' : 'Create account'}
              </button>
            </form>
          ) : otpStep === 'request' ? (
            <form onSubmit={handleRequestCode} className="space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="otp-name" className="block text-sm font-medium text-foreground mb-1.5">
                  Full name
                </label>
                <input
                  id="otp-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="John Doe"
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="otp-email" className="block text-sm font-medium text-foreground mb-1.5">
                  Email address
                </label>
                <input
                  id="otp-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow placeholder:text-muted-foreground"
                  placeholder="you@example.com"
                  disabled={loading}
                />
              </div>

              <ReferralCodeField
                idPrefix="otp"
                value={referralCode}
                onChange={setReferralCode}
                expanded={showReferralField}
                onExpand={() => setShowReferralField(true)}
                disabled={loading}
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-secondary text-secondary-foreground rounded-full font-medium hover:bg-secondary/90 focus:ring-2 focus:ring-secondary focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending code...' : 'Send code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
                  {error}
                </div>
              )}

              <p className="text-sm text-muted-foreground">
                We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
              </p>

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-foreground mb-1.5">
                  Verification code
                </label>
                <input
                  id="code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="000000"
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-muted-foreground">Expires in 10 minutes</p>
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full py-3 px-4 bg-secondary text-secondary-foreground rounded-full font-medium hover:bg-secondary/90 focus:ring-2 focus:ring-secondary focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Verifying...' : 'Verify & create account'}
              </button>

              <button
                type="button"
                onClick={() => setOtpStep('request')}
                className="w-full text-sm text-primary hover:text-accent font-medium"
                disabled={loading}
              >
                Use a different email
              </button>
            </form>
          )}
          </div>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/auth/login" className="font-medium text-primary hover:text-accent">
            Sign in
          </Link>
        </p>

        <p className="text-center text-xs text-muted-foreground">
          By creating an account, you agree to our{' '}
          <Link href="/terms" className="underline hover:text-primary">Terms of Service</Link>
          {' '}and{' '}
          <Link href="/privacy" className="underline hover:text-primary">Privacy Policy</Link>
        </p>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>}>
      <SignupContent />
    </Suspense>
  )
}
