-- A borrower can only have one active (requested/approved/borrowed) transaction
-- per book at a time. Application code in requestBorrow() already checks this
-- before creating a row, but a DB-level partial unique index closes the race
-- window between two concurrent requests (two rapid clicks, two tabs) that the
-- app-level check alone can't fully prevent.
CREATE UNIQUE INDEX "transactions_one_active_request_per_book_borrower"
ON "transactions" ("book_id", "borrower_id")
WHERE "status" IN ('requested', 'approved', 'borrowed');
