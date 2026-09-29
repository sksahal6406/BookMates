'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store/app-store'
import type { UserProfile } from '@/lib/supabase/database.types'
import type { User } from '@supabase/supabase-js'

interface SessionContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const setUserProfile = useAppStore((s) => s.setUser)
  const clearUserProfile = useAppStore((s) => s.clearUser)
  const supabase = createClient()

  const fetchProfile = async (u: User) => {
    const { data } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', u.id)
      .single()
    if (data) {
      setProfile(data as UserProfile)
      setUserProfile(data as UserProfile)
    }
  }

  const refreshProfile = async () => {
    if (user) await fetchProfile(user)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    clearUserProfile()
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user)
      } else {
        setProfile(null)
        clearUserProfile()
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <SessionContext.Provider value={{ user, profile, loading, refreshProfile, signOut }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used within SessionProvider')
  return context
}