'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Author, Work } from '@prisma/client'

export const myAuthorKey = ['my-author'] as const

type AuthorWithWorks = Author & { works: Work[] }

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error ?? fallback
}

export function useMyAuthor() {
  return useQuery({
    queryKey: myAuthorKey,
    queryFn: async (): Promise<{ author: AuthorWithWorks | null }> => {
      const res = await fetch('/api/authors/me', { credentials: 'include' })
      if (!res.ok) throw new Error('Could not load your author profile')
      return res.json()
    },
  })
}

export function useApplyAsAuthor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      displayName: string
      bio?: string
      area?: string
      languages: string[]
      genres: string[]
      links: { label: string; url: string }[]
    }): Promise<Author> => {
      const res = await fetch('/api/authors', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not submit your application'))
      const { author } = await res.json()
      return author
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}

export function useUpdateAuthorProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData): Promise<Author> => {
      const res = await fetch('/api/authors/me', {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not save changes'))
      const { author } = await res.json()
      return author
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}

export function useCreateWork() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData): Promise<Work> => {
      const res = await fetch('/api/authors/me/works', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not add this work'))
      const { work } = await res.json()
      return work
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}

export function useUpdateWork() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: FormData }): Promise<Work> => {
      const res = await fetch(`/api/authors/me/works/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not save this work'))
      const { work } = await res.json()
      return work
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}

export function useDeleteWork() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const res = await fetch(`/api/authors/me/works/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) throw new Error(await parseError(res, 'Could not remove this work'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}

export function useReorderWorks() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (orderedIds: string[]): Promise<void> => {
      const res = await fetch('/api/authors/me/works/reorder', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not reorder your works'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myAuthorKey })
    },
  })
}
