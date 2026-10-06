-- AlterEnum
ALTER TYPE "PointsReason" ADD VALUE 'late_compensation';

-- DropIndex
DROP INDEX "points_ledger_transaction_id_reason_key";

-- CreateIndex
CREATE UNIQUE INDEX "points_ledger_transaction_id_user_id_reason_key" ON "points_ledger"("transaction_id", "user_id", "reason");
