// Server-only: stores already-validated images (see src/lib/uploads/image.ts
// for the magic-byte check) and returns the public URL they're reachable at.
//
// Uses Cloudflare R2 when its env vars are set, and otherwise falls back to
// writing into public/uploads/ — the same swap-by-env-var pattern mailer.ts
// uses for Mailpit vs. real SMTP, so local dev needs no cloud credentials.
// On Vercel the deployed filesystem is read-only outside /tmp and not shared
// across instances, so the fallback only works for local dev, never prod.

import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3"

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME
// Public base URL the bucket is served from (R2.dev subdomain or a custom
// domain), no trailing slash — see .env.example for how to get this.
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "")

const r2Configured = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_PUBLIC_URL
)

const client = r2Configured
  ? new S3Client({
      region: "auto",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID!, secretAccessKey: R2_SECRET_ACCESS_KEY! },
    })
  : null

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
}

const LOCAL_UPLOAD_ROOT = join(process.cwd(), "public", "uploads")

/**
 * Stores one image under `<folder>/<filename>` and returns the URL to save
 * on the record (an absolute R2 URL in production, a `/uploads/...` path
 * locally). `filename` must already be the server-generated random name from
 * `validateImageUpload` — never a client-supplied one.
 */
export async function storeImage(folder: string, filename: string, buffer: Buffer): Promise<string> {
  if (client) {
    const key = `${folder}/${filename}`
    const extension = filename.split(".").pop() ?? ""
    await client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: CONTENT_TYPES[extension] ?? "application/octet-stream",
      })
    )
    return `${R2_PUBLIC_URL}/${key}`
  }

  const dir = join(LOCAL_UPLOAD_ROOT, folder)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, filename), buffer)
  return `/uploads/${folder}/${filename}`
}
