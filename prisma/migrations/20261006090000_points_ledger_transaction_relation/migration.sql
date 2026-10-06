-- AddForeignKey
ALTER TABLE "points_ledger" ADD CONSTRAINT "points_ledger_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
