'use client'

import { useToast } from '@/hooks/use-toast'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Toaster() {
  const { toasts } = useToast()

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 md:w-96">
      {toasts.map(({ id, title, description, variant, open, onOpenChange }) => (
        <div
          key={id}
          className={cn(
            'relative flex items-start gap-3 p-4 rounded-lg border shadow-lg animate-in slide-in-from-right duration-300',
            {
              'bg-white border-neutral-200': variant === 'default',
              'bg-green-50 border-green-200 text-green-900': variant === 'success',
              'bg-red-50 border-red-200 text-red-900': variant === 'destructive',
              'bg-yellow-50 border-yellow-200 text-yellow-900': variant === 'warning',
            }
          )}
        >
          <div className="flex-1">
            {title && <div className="font-medium">{title}</div>}
            {description && <div className="text-sm opacity-90 mt-0.5">{description}</div>}
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="opacity-50 hover:opacity-100 transition-opacity"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}