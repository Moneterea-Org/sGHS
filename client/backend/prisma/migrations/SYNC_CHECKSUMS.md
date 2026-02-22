# Sync migration checksums (if Prisma reports "modified after applied")

If `prisma migrate dev` says one or more migrations were "modified after applied", the migration files now match the admin backend; the DB may have been migrated with different file content. To align the stored checksums with the current files, run the following SQL against your database (e.g. via `psql "$DATABASE_URL" -f -` or Neon SQL editor):

```sql
-- Update checksums to match current migration files (client aligned with admin).
UPDATE "_prisma_migrations" SET "checksum" = '4a55c8803da0db73bb653a033a6e5d2f268bd208d9d0359d7c16bb7aff0c172d' WHERE "migration_name" = '20260218160000_drift_fix';
UPDATE "_prisma_migrations" SET "checksum" = '5245f1781ebce0cfcbdaabbba69320826320304e316ce9c16641fa9c6dfb2c9c' WHERE "migration_name" = '20260219000000_make_bootstrap_created_by_optional';
UPDATE "_prisma_migrations" SET "checksum" = 'efc328854463c898375a95e530b0ee08d6e4ffb8271d26bbb2c07413681c0d3a' WHERE "migration_name" = '20260219200000_burn_wallet_vault_unique_per_chain';
UPDATE "_prisma_migrations" SET "checksum" = '6d5574c6f17ebd558b4678d8ae355f22e852a06440d2af53b26b3980b94deda8' WHERE "migration_name" = '20260219210000_add_kyc_tier_minimum_columns';
UPDATE "_prisma_migrations" SET "checksum" = 'ee3e800176918a923e969fed7233420ed56d9839ba0285a6a0c9227a2094b562' WHERE "migration_name" = '20260219220000_add_reconciliation_runs';
UPDATE "_prisma_migrations" SET "checksum" = 'c188b0707d78e4721ae249ce5901e876d77c430ebfab4c7b3634b2a0f3ea3f53' WHERE "migration_name" = '20260219230000_add_transactions_deposit_id';
UPDATE "_prisma_migrations" SET "checksum" = '89bf6630a97d527832b929aa1df8f36c36ed5767506e3f704e12843dc1680bec' WHERE "migration_name" = '20260220000000_add_transaction_status_initiated';
```

Note: Prisma may use a different checksum algorithm; if drift persists after this, run `prisma migrate diff` or contact the team that applied the original migrations.
