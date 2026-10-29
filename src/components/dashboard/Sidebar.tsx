'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Coins, LogOut, MessageCircle } from 'lucide-react'
import clsx from 'clsx'
import { useSession } from '@/components/auth/SessionProvider'
import { ADMIN_NAV_GROUP, NAV_GROUPS } from './nav'

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const { profile, signOut } = useSession()
  const navGroups = profile?.isAdmin ? [...NAV_GROUPS, ADMIN_NAV_GROUP] : NAV_GROUPS

  const displayName = profile?.name || profile?.email?.split('@')[0] || 'Reader'
  const initial = displayName.charAt(0).toUpperCase()

  async function handleSignOut() {
    await signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="px-6 pt-6 pb-4">
        <Link href="/shelf" className="font-display text-xl font-semibold text-foreground">
          BookMates
        </Link>
      </div>

      <Link
        href="/points"
        onClick={onNavigate}
        className="mx-4 mb-4 flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-secondary-foreground"
      >
        <div>
          <p className="text-xs opacity-80">Point balance</p>
          <p className="font-display text-2xl font-semibold leading-tight">
            {profile ? profile.pointsBalance.toLocaleString('en-IN') : '—'}
          </p>
        </div>
        <Coins className="h-6 w-6 opacity-80" aria-hidden />
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        {navGroups.map((group, i) => (
          <div key={group.heading ?? i}>
            {group.heading && (
              <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {group.heading}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`)
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={clsx(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-4 pb-4">
        <a
          href="https://chat.whatsapp.com/E7kBtKvdRmVDaklnaCECXJ"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          Join our community
        </a>
      </div>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3">
          {profile?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt=""
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Log out"
            title="Log out"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
