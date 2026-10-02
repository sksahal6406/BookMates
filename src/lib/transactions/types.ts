// Client-safe shape of a transaction as the API actually returns it —
// passwordHash and the book's true coordinates stripped server-side by
// toPublicTransaction (src/lib/auth/serialize.ts).

import type { Book, Transaction, UserProfile } from '@prisma/client'

type PublicUser = Omit<UserProfile, 'passwordHash'>
type PublicBook = Omit<Book, 'latitude' | 'longitude'>

export type PublicTransaction = Transaction & {
  book: PublicBook
  borrower: PublicUser
  owner: PublicUser
}
