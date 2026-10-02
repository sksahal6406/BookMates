import type { Book, UserProfile } from "@prisma/client"

export function toPublicUser(profile: UserProfile): Omit<UserProfile, "passwordHash"> {
  const publicProfile: Partial<UserProfile> = { ...profile }
  delete publicProfile.passwordHash
  return publicProfile as Omit<UserProfile, "passwordHash">
}

/**
 * `Book.latitude/longitude` are true coordinates that must never leave the
 * server (see the field comment in prisma/schema.prisma) — Discover sends a
 * fuzzed pin instead. A transaction embeds the raw book row, so it needs the
 * same stripping before it reaches the borrower.
 */
export function toPublicBook(book: Book): Omit<Book, "latitude" | "longitude"> {
  const publicBook: Partial<Book> = { ...book }
  delete publicBook.latitude
  delete publicBook.longitude
  return publicBook as Omit<Book, "latitude" | "longitude">
}

/** Strips `passwordHash` from the two profiles, and the book's true coordinates, before a transaction leaves a route. */
export function toPublicTransaction<T extends { owner: UserProfile; borrower: UserProfile; book: Book }>(
  transaction: T
): Omit<T, "owner" | "borrower" | "book"> & {
  owner: Omit<UserProfile, "passwordHash">
  borrower: Omit<UserProfile, "passwordHash">
  book: Omit<Book, "latitude" | "longitude">
} {
  return {
    ...transaction,
    book: toPublicBook(transaction.book),
    owner: toPublicUser(transaction.owner),
    borrower: toPublicUser(transaction.borrower),
  }
}
