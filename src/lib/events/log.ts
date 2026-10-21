// Server-only: writes to EventLog, the general-purpose audit trail (see the
// model's comment in prisma/schema.prisma for why it's one shared table).
// Do not import from client components.

import type { Prisma, PrismaClient } from "@prisma/client"

/** Accepts either the top-level client or a `prisma.$transaction` callback's
 * `tx`, so a call site inside a transaction logs atomically with the state
 * change it's describing — a rollback then takes the log entry with it. */
type DbClient = PrismaClient | Prisma.TransactionClient

export type EntityType = "transaction" | "book" | "review" | "user" | "handoff_code" | "auth"

export interface LogEventInput {
  actorId: string | null
  entityType: EntityType
  entityId: string
  action: string
  metadata?: Prisma.InputJsonValue
}

/**
 * Records one audit trail row. Never throws into the caller's business logic
 * — a logging failure must not fail the request it's describing — so this
 * only rejects if `db` itself is already broken, in which case the caller's
 * own write is about to fail too.
 */
export async function logEvent(db: DbClient, input: LogEventInput): Promise<void> {
  try {
    await db.eventLog.create({
      data: {
        actorId: input.actorId,
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        metadata: input.metadata,
      },
    })
  } catch (err) {
    console.error(`[event-log] failed to record "${input.action}" for ${input.entityType}:${input.entityId}`, err)
  }
}
