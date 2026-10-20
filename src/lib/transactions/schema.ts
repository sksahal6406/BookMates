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

/** Mirrors the Prisma `HandoffKind` enum. */
export const handoffKindSchema = z.enum(["pickup", "return"])

export const handoffGenerateSchema = z.object({
  kind: handoffKindSchema,
})

export const handoffRedeemSchema = z.object({
  kind: handoffKindSchema,
  // Generated codes are 8 chars; the extra room absorbs the display dash and
  // any spacing a borrower types in. Normalization happens server-side.
  code: z.string().trim().min(1).max(32),
})

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
})

export const cancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
})

export const ownerReplySchema = z.object({
  reply: z.string().trim().min(1, "Write a reply first").max(1000),
})

export const ownerRatingSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
})
