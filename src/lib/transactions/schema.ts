import { z } from "zod"

export const createTransactionSchema = z.object({
  bookId: z.string().min(1),
})

export const transactionRoleSchema = z.object({
  role: z.enum(["borrower", "owner"]).default("borrower"),
})

export const meetupProposalSchema = z.object({
  place: z.string().trim().min(1).max(200),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  at: z.coerce.date().optional(),
  note: z.string().trim().max(300).optional(),
})

export const meetupResponseSchema = z.object({
  action: z.enum(["accept", "decline"]),
})
