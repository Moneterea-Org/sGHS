-- AlterTable: allow NULL for createdBy on chain_configurations (e.g. when seeded during bootstrap before staff exists)
ALTER TABLE "chain_configurations" ALTER COLUMN "createdBy" DROP NOT NULL;
