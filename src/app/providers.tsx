'use client'

import { SessionProvider } from '@/components/auth/SessionProvider'
import { ToastProvider } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/Toaster'
import { type ReactNode } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        {children}
        <Toaster />
      </ToastProvider>
    </SessionProvider>
  )
}