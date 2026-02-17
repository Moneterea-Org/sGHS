# Setup Guide

This guide walks you through setting up the shared database for the first time or on a new machine.

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (or your configured database)
- Access to the `shared-database` folder

## 🚀 Initial Setup

### Step 1: Install Dependencies

```bash
cd shared-database
npm install
```

This installs:
- `prisma` (CLI tool)
- `@prisma/client` (runtime library)

### Step 2: Configure Database Connection

Create or update `.env` file in `shared-database/`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/sghs?schema=public"
```

**Note**: Use the same `DATABASE_URL` format as your backend services.

### Step 3: Generate Prisma Client

```bash
npm run prisma:generate
```

This creates the Prisma client at `prisma/generated/client/`.

**Expected Output:**
```
✔ Generated Prisma Client (v6.19.0) to ./prisma/generated/client in 502ms
```

### Step 4: Verify Setup

Check that the client was generated:

```bash
ls -la prisma/generated/client/
```

You should see files like:
- `index.js` and `index.d.ts` (main entry points)
- `runtime/` directory (runtime libraries)
- `package.json` (client package info)

## 🔗 Linking to Backend Services

### Automatic Linking (Recommended)

Backend services automatically link to the shared client on `npm install` via the `postinstall` hook.

```bash
cd admin/backend
npm install  # Automatically runs prisma:link
```

### Manual Linking

If you need to manually create the link:

```bash
cd admin/backend
npm run prisma:link
```

**Expected Output:**
```
✅ Successfully linked shared Prisma client
   /path/to/admin/backend/node_modules/@prisma/client -> /path/to/shared-database/prisma/generated/client
```

## ✅ Verification

### Test the Setup

1. **Check Symlink:**
   ```bash
   ls -la admin/backend/node_modules/@prisma/client
   ```
   Should show a symlink pointing to the shared client.

2. **Test Import in TypeScript:**
   ```typescript
   import { PrismaClient } from '@prisma/client';
   // Should work without errors
   ```

3. **Run TypeScript Check:**
   ```bash
   cd admin/backend
   npx tsc --noEmit
   ```
   Should not show errors about missing `@prisma/client` types.

## 🔄 After Schema Changes

Whenever you modify `prisma/schema.prisma`:

1. **Generate Client:**
   ```bash
   cd shared-database
   npm run prisma:generate
   ```

2. **Link to Backends (if not automatic):**
   ```bash
   cd admin/backend
   npm run prisma:link
   ```

3. **Restart Backend Services:**
   Backend services need to be restarted to pick up new types.

## 🛠️ Development Workflow

### Daily Development

```bash
# 1. Make schema changes
vim prisma/schema.prisma

# 2. Create migration
npm run prisma:migrate

# 3. Client auto-regenerates, backends auto-link
# 4. Restart backend services
```

### Quick Schema Updates (Dev Only)

For rapid development, you can push schema changes without migrations:

```bash
npm run prisma:push
```

**⚠️ Warning**: Only use in development. Use migrations in production.

## 📝 Environment Variables

### Required

- `DATABASE_URL`: PostgreSQL connection string

### Optional

- `PRISMA_GENERATE_DATAPROXY`: Enable Prisma Data Proxy
- `PRISMA_CLI_QUERY_ENGINE_TYPE`: Query engine type

## 🔍 Troubleshooting

### Client Not Found Error

**Error:**
```
❌ Shared Prisma client not found. Please run: cd ../../shared-database && npm run prisma:generate
```

**Solution:**
```bash
cd shared-database
npm run prisma:generate
```

### Symlink Permission Errors

**Error:**
```
❌ Failed to create symlink: EACCES
```

**Solution:**
- Check file permissions
- Ensure you have write access to `node_modules/`
- Try running with appropriate permissions

### TypeScript Can't Find Types

**Error:**
```
Cannot find module '@prisma/client' or its corresponding type declarations
```

**Solution:**
1. Verify symlink exists: `ls -la node_modules/@prisma/client`
2. Regenerate client: `cd shared-database && npm run prisma:generate`
3. Relink: `cd admin/backend && npm run prisma:link`
4. Restart TypeScript server in your IDE

## 🎯 Next Steps

- Read the [Usage Guide](./usage.md) to learn how to use the shared database
- Check the [Migration Guide](./migrations.md) for database changes
- Review [Troubleshooting](./troubleshooting.md) for common issues

