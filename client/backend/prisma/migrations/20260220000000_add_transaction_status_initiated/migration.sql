-- Add INITIATED to TransactionStatus enum (schema had it, DB was missing it)
DO $$
BEGIN
  ALTER TYPE "TransactionStatus" ADD VALUE 'INITIATED';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;
