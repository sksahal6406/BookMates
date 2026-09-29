'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { addToast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    const handleAuth = async () => {
      const code = searchParams.get('code')
      const next = searchParams.get('next') || '/dashboard'
      const error = searchParams.get('error')
      const errorDescription = searchParams.get('error_description')

      if (error) {
        addToast({ title: 'Error', description: errorDescription || 'Authentication failed', variant: 'destructive' })
        router.push('/auth/login')
        return
      }

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) {
          addToast({ title: 'Error', description: exchangeError.message, variant: 'destructive' })
          router.push('/auth/login')
          return
        }
        addToast({ title: 'Welcome!', description: 'You have been signed in', variant: 'success' })
        router.push(next)
        router.refresh()
      } else {
        router.push('/auth/login')
      }
    }

    handleAuth()
  }, [router, searchParams, supabase, addToast])

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
      <div className="text-center">
        <svg className="animate-spin h-10 w-10 text-primary mx-auto" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <p className="mt-4 text-neutral-600">Completing sign in...</p>
      </div>
    </div>
  )
}

import { Suspense } from 'react'

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-neutral-50 flex items-center justify-center"><p className="text-neutral-600">Loading...</p></div>}>
      <AuthCallbackContent />
    </Suspense>
  )
}