'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { HandoffKind } from '@prisma/client'
import type { HandoffCodeMeta, PublicTransaction, ReturnSettlement } from './types'

export type TransactionRole = 'borrower' | 'owner'

export function myTransactionsKey(role: TransactionRole) {
  return ['my-transactions', role] as const
}

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null)
  return body?.error ?? fallback
}

export function useMyTransactions(role: TransactionRole) {
  return useQuery({
    queryKey: myTransactionsKey(role),
    queryFn: async (): Promise<{ transactions: PublicTransaction[] }> => {
      const res = await fetch(`/api/transactions?role=${role}`, { credentials: 'include' })
      if (!res.ok) throw new Error(await parseError(res, 'Could not load your transactions'))
      return res.json()
    },
  })
}

function useTransactionMutation<TInput>(
  url: (input: TInput) => string,
  options?: { body?: (input: TInput) => unknown }
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TInput): Promise<PublicTransaction> => {
      const res = await fetch(url(input), {
        method: 'POST',
        credentials: 'include',
        headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
        body: options?.body ? JSON.stringify(options.body(input)) : undefined,
      })
      if (!res.ok) throw new Error(await parseError(res, 'That action could not be completed'))
      const { transaction } = await res.json()
      return transaction
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
    },
  })
}

export function useRequestBorrow() {
  return useTransactionMutation<{ bookId: string }>(() => '/api/transactions', {
    body: (input) => input,
  })
}

export function useApproveBorrow() {
  return useTransactionMutation<{ transactionId: string }>(
    ({ transactionId }) => `/api/transactions/${transactionId}/approve`
  )
}

export function useDeclineBorrow() {
  return useTransactionMutation<{ transactionId: string }>(
    ({ transactionId }) => `/api/transactions/${transactionId}/decline`
  )
}

export function useCancelBorrow() {
  return useTransactionMutation<{ transactionId: string }>(
    ({ transactionId }) => `/api/transactions/${transactionId}/cancel`
  )
}

export interface MeetupProposalInput {
  transactionId: string
  place: string
  latitude: number
  longitude: number
  at?: string
  note?: string
}

export function useProposeMeetup() {
  return useTransactionMutation<MeetupProposalInput>(
    ({ transactionId }) => `/api/transactions/${transactionId}/meetup`,
    {
      body: (input) => ({
        place: input.place,
        latitude: input.latitude,
        longitude: input.longitude,
        at: input.at,
        note: input.note,
      }),
    }
  )
}

export function useRespondToMeetup() {
  return useTransactionMutation<{ transactionId: string; action: 'accept' | 'decline' }>(
    ({ transactionId }) => `/api/transactions/${transactionId}/meetup/respond`,
    { body: ({ action }) => ({ action }) }
  )
}

export function handoffCodesKey(transactionId: string) {
  return ['handoff-codes', transactionId] as const
}

/** Expiry/attempts state of the live codes. Never returns the code itself. */
export function useHandoffCodes(transactionId: string, enabled: boolean) {
  return useQuery({
    queryKey: handoffCodesKey(transactionId),
    enabled,
    queryFn: async (): Promise<{ codes: HandoffCodeMeta[] }> => {
      const res = await fetch(`/api/transactions/${transactionId}/handoff`, {
        credentials: 'include',
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not load handoff status'))
      return res.json()
    },
  })
}

/**
 * Owner-side. The response carries the plain code, which the server will never
 * send again — the caller has to keep it on screen until it's handed over.
 */
export function useGenerateHandoffCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      transactionId: string
      kind: HandoffKind
    }): Promise<{ kind: HandoffKind; code: string; expiresAt: string }> => {
      const res = await fetch(`/api/transactions/${input.transactionId}/handoff`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: input.kind }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not generate a code'))
      return res.json()
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({ queryKey: handoffCodesKey(input.transactionId) })
    },
  })
}

/** Borrower-side. A `return` redeem also reports what the deposit settled to. */
export function useRedeemHandoffCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      transactionId: string
      kind: HandoffKind
      code: string
    }): Promise<{ transaction: PublicTransaction | null; settlement: ReturnSettlement | null }> => {
      const res = await fetch(`/api/transactions/${input.transactionId}/handoff/redeem`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: input.kind, code: input.code }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not confirm that code'))
      return res.json()
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
      void queryClient.invalidateQueries({ queryKey: handoffCodesKey(input.transactionId) })
    },
  })
}

/** Borrower-side: rates the book once the loan is returned. */
export function useSubmitBookReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      transactionId: string
      rating: number
      comment?: string
    }): Promise<void> => {
      const res = await fetch(`/api/transactions/${input.transactionId}/review`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: input.rating, comment: input.comment || undefined }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not post your review'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['book-reviews'] })
    },
  })
}

/** Borrower-side: rates their experience with the owner once the loan is returned. */
export function useRateOwner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      transactionId: string
      rating: number
      comment?: string
    }): Promise<void> => {
      const res = await fetch(`/api/transactions/${input.transactionId}/rate-owner`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: input.rating, comment: input.comment || undefined }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not post your rating'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
    },
  })
}

/** Owner-side: one public reply to a review of their book. */
export function useReplyToReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { reviewId: string; reply: string }): Promise<void> => {
      const res = await fetch(`/api/reviews/${input.reviewId}/reply`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: input.reply }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not post your reply'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['book-reviews'] })
    },
  })
}

/** Any signed-in reader. Repeat reports from the same person count once. */
export function useReportReview() {
  return useMutation({
    mutationFn: async (reviewId: string): Promise<void> => {
      const res = await fetch(`/api/reviews/${reviewId}/report`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not send your report'))
    },
  })
}

/** Cancels an approved loan (before pickup) or withdraws a request. Either side can cancel an approved loan. */
export function useCancelLoan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { transactionId: string; reason?: string }): Promise<void> => {
      const res = await fetch(`/api/transactions/${input.transactionId}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: input.reason || undefined }),
      })
      if (!res.ok) throw new Error(await parseError(res, 'Could not cancel this loan'))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['points-history'] })
    },
  })
}
