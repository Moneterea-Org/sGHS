# Scripts Directory

This directory contains utility scripts for the sGHS project.

## sync-shared-database.js

**Purpose:** Syncs the `shared-database` directory to each backend service, ensuring each service has its own copy for deployment.

**Usage:**
```bash
node scripts/sync-shared-database.js
```

**What it does:**
1. Copies essential files from `shared-database/` to:
   - `client/backend/shared-database/`
   - `admin/backend/shared-database/`

2. Copies the following:
   - `prisma/schema.prisma` - Database schema
   - `prisma/migrations/` - All migration files
   - `prisma/migration_lock.toml` - Migration lock file (if exists)
   - `package.json` - Prisma dependencies

3. Excludes:
   - `node_modules/` - Will be installed fresh
   - `prisma/generated/` - Will be generated during build
   - `docs/` - Not needed for deployment

**When it runs:**
- Automatically via Git pre-commit hook (before every commit)
- Manually when you run the script

**Why this exists:**
- Makes each backend service self-contained for deployment
- Allows Docker builds to use service-specific build contexts
- No need to access repository root during deployment
- Copies are committed to Git, so they're always available

**Note:** The pre-commit hook automatically stages the synced files, so they're included in your commit.

