-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PointsReason" ADD VALUE 'cancellation_fee';
ALTER TYPE "PointsReason" ADD VALUE 'cancellation_compensation';
ALTER TYPE "PointsReason" ADD VALUE 'owner_cancellation_penalty';

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "cancel_reason" TEXT,
ADD COLUMN     "cancelled_at" TIMESTAMP(3),
ADD COLUMN     "cancelled_by_id" TEXT;

