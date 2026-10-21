'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Book } from '@prisma/client'

export const myBooksKey = ['my-books'] as const

export function useMyBooks() {
  return useQuery({
    queryKey: myBooksKey,
    queryFn: async (): Promise<{ books: Book[] }> => {
      const res = await fetch('/api/books/mine', { credentials: 'include' })
      if (!res.ok) throw new Error('Could not load your books')
      return res.json()
    },
  })
}

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error ?? fallback
}

export function useCreateBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData): Promise<Book> => {
      const res = await fetch('/api/books', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not list this book'))
      const { book } = await res.json()
      return book
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myBooksKey })
    },
  })
}

export function useUpdateBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: FormData }): Promise<Book> => {
      const res = await fetch(`/api/books/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not save changes'))
      const { book } = await res.json()
      return book
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myBooksKey })
    },
  })
}

export function useDeleteBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const res = await fetch(`/api/books/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) throw new Error(await parseError(res, 'Could not delete this book'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myBooksKey })
    },
  })
}
