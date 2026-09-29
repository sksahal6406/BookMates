'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { useAppStore } from '@/lib/store/app-store'
import type { UserProfile } from '@prisma/client'

interface SessionContextValue {
  user: UserProfile | null
  profile: UserProfile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

// Access tokens live for 15 minutes; refresh proactively at the two-thirds
// mark so an idle tab doesn't lose its session to middleware redirects.
const SILENT_REFRESH_INTERVAL_MS = 10 * 60 * 1000

export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const setUserProfile = useAppStore((s) => s.setUser)
  const clearUserProfile = useAppStore((s) => s.clearUser)

  const fetchProfile = useCallback(async (): Promise<boolean> => {
    const res = await fetch('/api/auth/me', { credentials: 'include' })
    if (res.ok) {
      const { user } = await res.json()
      setProfile(user)
      setUserProfile(user)
      return true
    }
    return false
  }, [setUserProfile])

  const loadSession = useCallback(async () => {
    const ok = await fetchProfile()
    if (!ok) {
      const refreshRes = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
      if (refreshRes.ok) {
        await fetchProfile()
      } else {
        setProfile(null)
        clearUserProfile()
      }
    }
  }, [fetchProfile, clearUserProfile])

  const refreshProfile = async () => {
    await fetchProfile()
  }

  const signOut = async () => {
    await fetch('/api/auth/signout', { method: 'POST', credentials: 'include' })
    setProfile(null)
    clearUserProfile()
  }

  useEffect(() => {
    let ignore = false

    async function run() {
      await loadSession()
      if (!ignore) setLoading(false)
    }
    run()

    const interval = setInterval(() => {
      fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' }).catch(() => {})
    }, SILENT_REFRESH_INTERVAL_MS)

    return () => {
      ignore = true
      clearInterval(interval)
    }
  }, [loadSession])

  return (
    <SessionContext.Provider value={{ user: profile, profile, loading, refreshProfile, signOut }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used within SessionProvider')
  return context
}
