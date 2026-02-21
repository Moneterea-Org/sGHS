-- Add depositId to transactions (required by schema; add as nullable for existing DBs, backfill separately if needed).
ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "depositId" TEXT;

-- Unique constraint only on non-null values (allows multiple NULLs for legacy rows).
CREATE UNIQUE INDEX IF NOT EXISTS "transactions_depositId_key" ON "transactions"("depositId") WHERE "depositId" IS NOT NULL;

-- Foreign key to deposit_transactions (only enforced for non-null depositId).
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_depositId_fkey"
  FOREIGN KEY ("depositId") REFERENCES "deposit_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
