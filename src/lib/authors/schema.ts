// Client-safe: no DB or Node imports, so AuthorForm/WorksManager can share
// these schemas with the API routes (mirrors src/lib/books/schema.ts).

import { z } from "zod"
import { GENRE_OPTIONS, LANGUAGE_OPTIONS, WORK_TYPE_OPTIONS } from "./options"

export const MAX_LANGUAGES = 5
export const MAX_GENRES = 5
export const MAX_LINKS = 5

/** Array of values from a fixed vocabulary: capped length, no repeats. */
function uniqueArray<T extends z.ZodType<string>>(item: T, max: number) {
  return z
    .array(item)
    .max(max)
    .refine((values) => new Set(values).size === values.length, "Duplicate entries are not allowed")
    .default([])
}

/** A single social/external link: a label ("Instagram", "Website") plus a URL. */
export const authorLinkSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: z.string().trim().url().max(300),
})

export const authorApplicationSchema = z.object({
  displayName: z.string().trim().min(1, "Name is required").max(100),
  bio: z.string().trim().max(2000).optional(),
  area: z.string().trim().max(120).optional(),
  languages: uniqueArray(z.enum(LANGUAGE_OPTIONS), MAX_LANGUAGES),
  genres: uniqueArray(z.enum(GENRE_OPTIONS), MAX_GENRES),
  links: z.array(authorLinkSchema).max(MAX_LINKS).default([]),
})

export const authorUpdateSchema = authorApplicationSchema.partial()

export type AuthorApplicationInput = z.infer<typeof authorApplicationSchema>

export const workSchema = z.object({
  type: z.enum(WORK_TYPE_OPTIONS),
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(1000).optional(),
  year: z.coerce.number().int().min(1000).max(9999).optional(),
  externalUrl: z.string().trim().url("A valid link is required").max(300),
})

export const workUpdateSchema = workSchema.partial()

export type WorkInput = z.infer<typeof workSchema>

export const reorderWorksSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
})

export const contactMessageSchema = z.object({
  workId: z.string().trim().min(1).optional(),
  message: z.string().trim().min(1, "Message is required").max(2000),
})

/** Public directory search/filter params. */
export const authorDirectoryQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  language: z.enum(LANGUAGE_OPTIONS).optional(),
  genre: z.string().trim().max(60).optional(),
  type: z.enum(WORK_TYPE_OPTIONS).optional(),
  page: z.coerce.number().int().min(1).default(1),
})
