'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { useSession } from '@/components/auth/SessionProvider'
import { Sidebar } from './Sidebar'
import { VerifyEmailBanner } from './VerifyEmailBanner'
import { FeedbackButton } from '@/components/feedback/FeedbackButton'

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, loading } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Access tokens are refreshed client-side by SessionProvider, so the guard
  // lives here rather than on the server where an expired token would bounce
  // users who still hold a valid refresh token.
  useEffect(() => {
    if (!loading && !profile) {
      router.replace(`/auth/login?redirectTo=${encodeURIComponent(pathname)}`)
    }
  }, [loading, profile, router, pathname])

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border lg:block">
        <Sidebar />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Link href="/shelf" className="font-display text-lg font-semibold">
          BookMates
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="rounded-lg p-2 hover:bg-muted"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      <div
        className={`fixed inset-0 z-40 lg:hidden ${open ? '' : 'pointer-events-none'}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ease-in-out ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setOpen(false)}
        />
        <div
          className={`absolute inset-y-0 left-0 w-64 border-r border-border bg-background shadow-xl transition-transform duration-300 ease-in-out ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="absolute right-3 top-4 z-10 rounded-lg p-1 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
          <Sidebar onNavigate={() => setOpen(false)} />
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        {!profile.emailVerified && <VerifyEmailBanner />}
        {children}
      </main>

      <FeedbackButton />
    </div>
  )
}
