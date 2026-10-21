import { z } from "zod"
import { MAX_DEPOSIT_POINTS, MIN_DEPOSIT_POINTS } from "@/lib/points/rules"

export const BOOK_CONDITIONS = ["new", "like_new", "good", "fair"] as const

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

export const bookFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(200),
  genre: z.array(z.string().trim().min(1)).min(1).max(5),
  language: z.string().trim().min(1).max(60),
  condition: z.enum(BOOK_CONDITIONS),
  description: z.string().trim().max(2000).optional(),
  depositPoints: z.coerce
    .number()
    .int()
    .min(MIN_DEPOSIT_POINTS, `Deposit must be at least ${MIN_DEPOSIT_POINTS} points`)
    .max(MAX_DEPOSIT_POINTS, `Deposit can be at most ${MAX_DEPOSIT_POINTS} points`),
  maxBorrowDays: z.coerce.number().int().min(1).max(90).default(14),
  availability: availabilitySchema,
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  areaLabel: z.string().trim().max(120).optional(),
})

export type BookFieldsInput = z.infer<typeof bookFieldsSchema>
