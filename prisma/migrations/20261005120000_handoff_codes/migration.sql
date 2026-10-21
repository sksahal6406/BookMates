-- CreateEnum
CREATE TYPE "HandoffKind" AS ENUM ('pickup', 'return');

-- CreateTable
CREATE TABLE "handoff_codes" (
    "id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "kind" "HandoffKind" NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "handoff_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "handoff_codes_transaction_id_kind_idx" ON "handoff_codes"("transaction_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "points_ledger_transaction_id_reason_key" ON "points_ledger"("transaction_id", "reason");

-- AddForeignKey
ALTER TABLE "handoff_codes" ADD CONSTRAINT "handoff_codes_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
