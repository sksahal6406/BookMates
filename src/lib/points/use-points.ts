'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import type { PointsPage } from './types'

export const pointsHistoryKey = ['points-history'] as const

/**
 * The ledger, newest first, one page at a time. Every page carries the current
 * summary, so the balance cards refresh along with the list — but only the
 * first page's copy is read, to avoid the numbers shifting as you scroll.
 */
export function usePointsHistory() {
  return useInfiniteQuery({
    queryKey: pointsHistoryKey,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<PointsPage> => {
      const query = pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ''
      const res = await fetch(`/api/points${query}`, { credentials: 'include' })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error ?? 'Could not load your points history')
      }
      return res.json()
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })
}
