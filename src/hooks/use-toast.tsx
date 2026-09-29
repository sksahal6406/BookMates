'use client'

import { createContext, useContext, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react'

interface Toast {
  id: string
  title?: string
  description?: string
  variant?: 'default' | 'success' | 'destructive' | 'warning'
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface ToastContextValue {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id' | 'open' | 'onOpenChange'>) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = (toast: Omit<Toast, 'id' | 'open' | 'onOpenChange'>) => {
    const id = Math.random().toString(36).slice(2)
    const newToast: Toast = {
      ...toast,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) {
          setToasts((t) => t.filter((toast) => toast.id !== id))
        }
      },
    }
    setToasts((t) => [...t, newToast])
    setTimeout(() => newToast.onOpenChange(false), 5000)
  }

  return (
    <ToastContext.Provider value={{ toasts, addToast }}>
      {children}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}