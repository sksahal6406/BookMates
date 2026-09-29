import pg from "pg"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is not set")
}

const pool = new pg.Pool({ connectionString, max: 10 })
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({ adapter } as unknown as ConstructorParameters<typeof PrismaClient>[0])

if (process.env.NODE_ENV !== "production") {
  ;(globalThis as unknown as { prisma: typeof prisma }).prisma = prisma
}

export { prisma, pool, adapter }
export default prisma