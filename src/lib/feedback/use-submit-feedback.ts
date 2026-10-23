'use client'

import { useMutation } from '@tanstack/react-query'

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error ?? fallback
}

export function useSubmitFeedback() {
  return useMutation({
    mutationFn: async (formData: FormData): Promise<void> => {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not send feedback'))
    },
  })
}
