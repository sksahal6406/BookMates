'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Author, AuthorMessage, AuthorStatus, UserProfile, Work } from '@prisma/client'

type AuthorWithWorks = Author & { works: Work[] }

export const adminAuthorsKey = (status?: AuthorStatus) => ['admin-authors', status ?? 'all'] as const
export const adminMessagesKey = ['admin-messages'] as const

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error ?? fallback
}

export function useAdminAuthors(status?: AuthorStatus) {
  return useQuery({
    queryKey: adminAuthorsKey(status),
    queryFn: async (): Promise<{ authors: AuthorWithWorks[] }> => {
      const url = status ? `/api/admin/authors?status=${status}` : '/api/admin/authors'
      const res = await fetch(url, { credentials: 'include' })
      if (!res.ok) throw new Error(await parseError(res, 'Could not load authors'))
      return res.json()
    },
  })
}

interface AdminAuthorUpdate {
  authorId: string
  status?: AuthorStatus
  rejectionReason?: string
  profile?: {
    displayName?: string
    bio?: string
    area?: string
    languages?: string[]
    genres?: string[]
  }
}

export function useSetAuthorStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ authorId, status, rejectionReason, profile }: AdminAuthorUpdate): Promise<Author> => {
      const res = await fetch(`/api/admin/authors/${authorId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, rejectionReason, profile }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not update this author'))
      const { author } = await res.json()
      return author
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-authors'] })
    },
  })
}

export type AdminAuthorMessage = AuthorMessage & {
  author: Pick<Author, 'id' | 'displayName' | 'slug'>
  fromUser: Pick<UserProfile, 'id' | 'name' | 'email'>
  work: Pick<Work, 'id' | 'title'> | null
}

export function useAdminMessages() {
  return useQuery({
    queryKey: adminMessagesKey,
    queryFn: async (): Promise<{ messages: AdminAuthorMessage[] }> => {
      const res = await fetch('/api/admin/messages', { credentials: 'include' })
      if (!res.ok) throw new Error(await parseError(res, 'Could not load messages'))
      return res.json()
    },
  })
}
