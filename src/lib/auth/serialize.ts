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

/**
 * What the *other* person on a loan may see about a user. This is an
 * allowlist on purpose: `UserProfile` also holds the email and the exact
 * saved location (often a home address), which must never reach a counterparty
 * — a borrower can request any book without the owner's approval. Fields added
 * to `UserProfile` later stay private until they are listed here.
 */
export type CounterpartyProfile = Pick<
  UserProfile,
  | "id"
  | "name"
  | "avatarUrl"
  | "bio"
  | "ratingAvg"
  | "ratingCount"
  | "isVerified"
  | "totalLent"
  | "totalBorrowed"
  | "createdAt"
>

export function toCounterparty(profile: UserProfile): CounterpartyProfile {
  return {
    id: profile.id,
    name: profile.name,
    avatarUrl: profile.avatarUrl,
    bio: profile.bio,
    ratingAvg: profile.ratingAvg,
    ratingCount: profile.ratingCount,
    isVerified: profile.isVerified,
    totalLent: profile.totalLent,
    totalBorrowed: profile.totalBorrowed,
    createdAt: profile.createdAt,
  }
}

/**
 * Shapes a transaction for the two people on it: both profiles are reduced to
 * the counterparty allowlist, and the book's true coordinates are stripped.
 */
export function toPublicTransaction<T extends { owner: UserProfile; borrower: UserProfile; book: Book }>(
  transaction: T
): Omit<T, "owner" | "borrower" | "book"> & {
  owner: CounterpartyProfile
  borrower: CounterpartyProfile
  book: Omit<Book, "latitude" | "longitude">
} {
  return {
    ...transaction,
    book: toPublicBook(transaction.book),
    owner: toCounterparty(transaction.owner),
    borrower: toCounterparty(transaction.borrower),
  }
}
