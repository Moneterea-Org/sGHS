#!/usr/bin/env node
/**
 * Fixes 20260218160000_drift_fix in _prisma_migrations so Prisma no longer
 * reports it as "failed" or "modified after applied":
 * - Sets checksum to match current migration file
 * - Sets finished_at, clears logs/rolled_back_at, sets applied_steps_count so it is marked succeeded
 *
 * Run from client/backend: node scripts/sync-drift-fix-checksum.mjs
 * Requires: DATABASE_URL in .env
 */
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const migrationPath = path.join(root, 'prisma/migrations/20260218160000_drift_fix/migration.sql');
const content = readFileSync(migrationPath, 'utf8');
const checksum = createHash('sha256').update(content).digest('hex');

const { PrismaClient } = await import('@prisma/client');
const prisma = new PrismaClient();

await prisma.$executeRawUnsafe(
  `UPDATE "_prisma_migrations"
   SET "checksum" = $1, "finished_at" = NOW(), "logs" = NULL, "rolled_back_at" = NULL, "applied_steps_count" = 1
   WHERE "migration_name" = '20260218160000_drift_fix'`,
  checksum
);

console.log('Updated 20260218160000_drift_fix: checksum set and migration marked as succeeded.');
await prisma.$disconnect();
