-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN "referral_code" TEXT;
ALTER TABLE "user_profiles" ADD COLUMN "referred_by_id" TEXT;
ALTER TABLE "user_profiles" ADD COLUMN "referral_rewarded_at" TIMESTAMP(3);

-- Backfill: deterministic 8-char code derived from each row's own id, so
-- every existing row gets a non-null value before the column is made
-- required. Collision odds are negligible (32 bits of entropy per row) for
-- a backfill of this size — new rows going forward get their code from
-- src/lib/referral/code.ts, which retries on a collision.
UPDATE "user_profiles" SET "referral_code" = upper(substr(md5("id"), 1, 8)) WHERE "referral_code" IS NULL;

-- AlterTable
ALTER TABLE "user_profiles" ALTER COLUMN "referral_code" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_referral_code_key" ON "user_profiles"("referral_code");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_referred_by_id_fkey" FOREIGN KEY ("referred_by_id") REFERENCES "user_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
