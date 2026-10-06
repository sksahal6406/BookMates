'use client'

import { useQuery } from '@tanstack/react-query'

export interface BookReview {
  id: string
  rating: number
  comment: string | null
  createdAt: string
  reviewerName: string
  ownerReply: string | null
  ownerReplyAt: string | null
}

/** The visible reviews of a book. Reported-and-hidden reviews never appear here. */
export function useBookReviews(bookId: string) {
  return useQuery({
    queryKey: ['book-reviews', bookId],
    queryFn: async (): Promise<BookReview[]> => {
      const res = await fetch(`/api/books/${bookId}/reviews`, { credentials: 'include' })
      if (!res.ok) throw new Error('Could not load reviews')
      const body = await res.json()
      return body.reviews
    },
  })
}
