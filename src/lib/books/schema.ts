// Client-safe: no DB or Node imports here, so client components (BookForm)
// can share these constants/schemas with the API routes.

import { z } from "zod"
import { MAX_DEPOSIT_POINTS, MIN_DEPOSIT_POINTS } from "@/lib/points/rules"

/** Every condition a book has ever been allowed to have — kept for books
 * that already carry a retired value (see ADDABLE_BOOK_CONDITIONS). */
export const BOOK_CONDITIONS = ["new", "like_new", "good", "fair"] as const

/** Offered when creating a new listing. "like_new" is retired going
 * forward, but stays valid on books that already have it — see
 * `bookUpdateFieldsSchema` and BookForm's grandfather-in logic. */
export const ADDABLE_BOOK_CONDITIONS = ["new", "good", "fair"] as const

export const MIN_BORROW_DAYS = 1
export const MAX_BORROW_DAYS = 30
/** The ceiling this project used before MAX_BORROW_DAYS was tightened to 30
 * — still honored when *updating* a book (see bookUpdateFieldsSchema) so an
 * existing listing agreed under the old rule doesn't fail validation just
 * because an unrelated field on the same form got edited (BookForm resends
 * every field on every save, not just the ones that changed). */
const LEGACY_MAX_BORROW_DAYS = 90

/** Deposits must land on a multiple of this, e.g. 100, 110, 120 — never 133. */
export const DEPOSIT_STEP = 10

/**
 * Shape of the `Book.availability` Json field. No Prisma model backs this —
 * it's free-form Json typed here so both the API route and the form agree
 * on its structure.
 */
export const availabilitySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("always") }),
  z.object({ type: z.literal("days"), days: z.array(z.string().min(1)).min(1) }),
  z.object({ type: z.literal("appointment"), note: z.string().trim().max(200).optional() }),
])

/** Used by POST (creating a new book) — the tightened rules apply in full. */
export const bookFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(200),
  genre: z.array(z.string().trim().min(1)).min(1).max(5),
  language: z.string().trim().min(1).max(60),
  condition: z.enum(ADDABLE_BOOK_CONDITIONS),
  description: z.string().trim().max(2000).optional(),
  depositPoints: z.coerce
    .number()
    .int()
    .min(MIN_DEPOSIT_POINTS, `Deposit must be at least ${MIN_DEPOSIT_POINTS} points`)
    .max(MAX_DEPOSIT_POINTS, `Deposit can be at most ${MAX_DEPOSIT_POINTS} points`)
    .refine((v) => v % DEPOSIT_STEP === 0, `Deposit must be in steps of ${DEPOSIT_STEP} points`),
  maxBorrowDays: z.coerce.number().int().min(MIN_BORROW_DAYS).max(MAX_BORROW_DAYS).default(14),
  availability: availabilitySchema,
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  areaLabel: z.string().trim().max(120).optional(),
})

/**
 * Used by PATCH (editing an existing book) instead of bookFieldsSchema.
 * Backward-compatible with values that predate the tightened rules above
 * — a retired condition, a deposit not on a 10-point step, or up to the old
 * 90-day borrow ceiling. An owner can still only *pick* a new value from the
 * tightened options in BookForm; this only keeps re-saving an untouched
 * legacy field from failing.
 */
export const bookUpdateFieldsSchema = bookFieldsSchema.extend({
  condition: z.enum(BOOK_CONDITIONS),
  depositPoints: z.coerce
    .number()
    .int()
    .min(MIN_DEPOSIT_POINTS, `Deposit must be at least ${MIN_DEPOSIT_POINTS} points`)
    .max(MAX_DEPOSIT_POINTS, `Deposit can be at most ${MAX_DEPOSIT_POINTS} points`),
  maxBorrowDays: z.coerce.number().int().min(MIN_BORROW_DAYS).max(LEGACY_MAX_BORROW_DAYS).default(14),
})

export type BookFieldsInput = z.infer<typeof bookFieldsSchema>
