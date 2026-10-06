// Client-side shapes of what /api/points returns — dates arrive as ISO
// strings, not Date objects, once they've been through JSON.

import type { PointsReason } from '@prisma/client'

export interface PointsSummary {
  available: number
  onHold: number
  lifetimeEarned: number
}

export interface PointsHistoryEntry {
  id: string
  amount: number
  reason: PointsReason
  createdAt: string
  book: { id: string; title: string } | null
}

export interface PointsPage {
  summary: PointsSummary
  entries: PointsHistoryEntry[]
  nextCursor: string | null
}
