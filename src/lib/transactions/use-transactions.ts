'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PublicTransaction } from './types'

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
