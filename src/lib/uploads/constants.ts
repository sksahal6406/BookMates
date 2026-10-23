// Client-safe limits shared between the upload form and the server-only
// validation in image.ts — kept separate so client components never pull in
// image.ts's fs/crypto-touching code.
export const MAX_BOOK_PHOTOS = 5
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
