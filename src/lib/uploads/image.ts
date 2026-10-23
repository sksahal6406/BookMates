// Server-only: validates and names user-uploaded images. Do not import this
// from client components.
//
// Uploads are served from our own origin, so a file the browser treats as HTML
// or SVG would run script with the visitor's session. We therefore never trust
// the client's filename or Content-Type: the kind is decided by the file's own
// leading bytes, only a fixed set of raster formats is accepted, and the stored
// name gets a server-chosen random name and extension.

import { randomUUID } from "crypto"
import { HttpError } from "@/lib/api/http-error"
import { MAX_IMAGE_BYTES } from "./constants"

export { MAX_BOOK_PHOTOS, MAX_IMAGE_BYTES } from "./constants"

type ImageKind = "jpg" | "png" | "webp" | "gif"

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((byte, i) => bytes[offset + i] === byte)
}

/** Identifies an image by its magic bytes; returns null for anything else (HTML, SVG, scripts, ...). */
function detectImageKind(bytes: Uint8Array): ImageKind | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpg"
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png"
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38]) && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
    return "gif" // GIF87a / GIF89a
  }
  // WebP: "RIFF" <4-byte size> "WEBP"
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "webp"
  return null
}

/**
 * Checks size and real content type, then returns the bytes plus a safe
 * filename. Throws a 400 `HttpError` the route can pass straight to the client.
 */
export async function validateImageUpload(file: File): Promise<{ buffer: Buffer; filename: string }> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(`Each photo must be ${MAX_IMAGE_BYTES / (1024 * 1024)} MB or smaller`, 400)
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const kind = detectImageKind(buffer)
  if (!kind) {
    throw new HttpError("Only JPG, PNG, WebP or GIF images are allowed", 400)
  }

  return { buffer, filename: `${randomUUID()}.${kind}` }
}
