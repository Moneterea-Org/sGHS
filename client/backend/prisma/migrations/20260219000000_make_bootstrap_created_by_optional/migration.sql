-- Make createdBy optional for bootstrap-created records (system) so all platform
-- resources can be created during initial bootstrap without requiring Staff to exist.

ALTER TABLE "blockchain_settings" ALTER COLUMN "createdBy" DROP NOT NULL;
ALTER TABLE "smart_contracts" ALTER COLUMN "createdBy" DROP NOT NULL;
ALTER TABLE "chain_configurations" ALTER COLUMN "createdBy" DROP NOT NULL;
ALTER TABLE "cleanup_settings" ALTER COLUMN "createdBy" DROP NOT NULL;
ALTER TABLE "SecurityPolicy" ALTER COLUMN "createdBy" DROP NOT NULL;
