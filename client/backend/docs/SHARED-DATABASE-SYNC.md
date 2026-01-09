# Shared Database Sync Setup

## Overview

This project uses a **shared-database** directory at the repository root that contains the Prisma schema and migrations. To make each backend service self-contained for deployment, we automatically sync a copy of `shared-database` into each backend service directory before every commit.

## How It Works

### 1. Pre-Commit Hook

A Git pre-commit hook automatically runs `scripts/sync-shared-database.js` before every commit. This script:

- Copies `shared-database/` to `client/backend/shared-database/`
- Copies `shared-database/` to `admin/backend/shared-database/`
- Automatically stages the copied files for commit

### 2. What Gets Copied

- ✅ `prisma/schema.prisma` - Database schema
- ✅ `prisma/migrations/` - All migration files
- ✅ `prisma/migration_lock.toml` - Migration lock (if exists)
- ✅ `package.json` - Prisma dependencies

### 3. What Gets Excluded

- ❌ `node_modules/` - Installed fresh during build
- ❌ `prisma/generated/` - Generated during build
- ❌ `docs/` - Not needed for deployment

## Benefits

1. **Self-Contained Services**: Each backend service has everything it needs in its own directory
2. **Flexible Build Contexts**: Docker can use service-specific build contexts (e.g., `client/backend`)
3. **No Root Context Needed**: Deployment platforms don't need access to repository root
4. **Always in Sync**: Pre-commit hook ensures copies are always up-to-date
5. **Committed to Git**: Copies are tracked in Git, so they're available immediately

## Manual Sync

If you need to sync manually (e.g., after pulling changes):

```bash
node scripts/sync-shared-database.js
```

## Docker Build Context

With this setup, Docker builds can use service-specific build contexts:

**Before (required root context):**
```dockerfile
# Build context: . (repository root)
COPY client/backend/src ./src
COPY shared-database ./shared-database
```

**After (service-specific context):**
```dockerfile
# Build context: client/backend
COPY src ./src
COPY shared-database ./shared-database  # Local copy!
```

## Deployment Configuration

### Dokploy

- **Build Context**: `client/backend` (service directory)
- **Dockerfile Path**: `Dockerfile.dokploy` (relative to build context)
- **No root context needed!**

### Docker Compose

For local development, you can still use root context if preferred. The service-specific context works for both scenarios.

## Troubleshooting

### Pre-commit hook not running

1. Check if the hook is executable:
   ```bash
   chmod +x .git/hooks/pre-commit
   ```

2. On Windows, ensure Git Bash is being used (not CMD)

### Sync script fails

1. Ensure Node.js is installed and in PATH
2. Check that `shared-database/` exists at repository root
3. Verify you have write permissions to backend service directories

### Files not being committed

The pre-commit hook automatically stages synced files. If they're not being committed:

1. Check `.gitignore` - ensure `client/backend/shared-database` is NOT ignored
2. Manually stage: `git add client/backend/shared-database admin/backend/shared-database`

## Files Modified

- `scripts/sync-shared-database.js` - Sync script
- `.git/hooks/pre-commit` - Pre-commit hook
- `client/backend/Dockerfile.dokploy` - Updated for service context
- `admin/backend/Dockerfile.dokploy` - (if exists, update similarly)
- `.gitignore` - Ensures copies are tracked

## Related Documentation

- `scripts/README.md` - Script documentation
- `client/backend/DOKPLOY.md` - Deployment guide
- `shared-database/docs/` - Shared database documentation


Also if /wallets returns a list of user wallet address added and verified, they should proceed to mint and not have to add a new wallet address again, there should be a nice button or indicator somewhere that allow them to add a new wallet if they want