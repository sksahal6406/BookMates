import { NextResponse } from "next/server"
import { z } from "zod"

/** Thrown by server-only data-layer functions when a request should map to a specific HTTP status (404/403/400) rather than the generic 500 fallback. */
export class HttpError extends Error {
  status: number
  /** Seconds the client should wait before retrying (sent as `Retry-After` on 429s). */
  retryAfterSeconds?: number

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message)
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** Shared catch-block mapping for the transaction routes — zod/HttpError get their real status, anything else is a 500. */
export function handleApiError(error: unknown, label: string): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: error.flatten().fieldErrors },
      { status: 400 }
    )
  }
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message },
      {
        status: error.status,
        headers: error.retryAfterSeconds ? { "Retry-After": String(error.retryAfterSeconds) } : undefined,
      }
    )
  }

  console.error(`${label}:`, error)
  return NextResponse.json({ error: "Internal server error" }, { status: 500 })
}
