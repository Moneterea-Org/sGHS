# Troubleshooting Guide

Common issues and solutions when working with the shared database setup.

## 🔍 Common Issues

### 1. Prisma Client Not Found

**Error:**
```
Cannot find module '@prisma/client' or its corresponding type declarations
```

**Solutions:**

1. **Check if client is generated:**
   ```bash
   cd shared-database
   ls -la prisma/generated/client/
   ```
   If empty or missing, run:
   ```bash
   npm run prisma:generate
   ```

2. **Check symlink:**
   ```bash
   cd admin/backend
   ls -la node_modules/@prisma/client
   ```
   Should show a symlink. If not:
   ```bash
   npm run prisma:link
   ```

3. **Verify path:**
   ```bash
   readlink -f node_modules/@prisma/client
   ```
   Should point to `shared-database/prisma/generated/client`

### 2. TypeScript Can't Resolve Types

**Error:**
```
TS2307: Cannot find module '@prisma/client'
```

**Solutions:**

1. **Restart TypeScript server:**
   - VS Code: `Cmd/Ctrl + Shift + P` → "TypeScript: Restart TS Server"
   - Other IDEs: Restart IDE

2. **Clear TypeScript cache:**
   ```bash
   rm -rf node_modules/.cache
   rm -rf .tsbuildinfo
   ```

3. **Regenerate and relink:**
   ```bash
   cd shared-database && npm run prisma:generate
   cd ../admin/backend && npm run prisma:link
   ```

### 3. Symlink Creation Failed

**Error:**
```
❌ Failed to create symlink: EACCES
```

**Solutions:**

1. **Check permissions:**
   ```bash
   ls -la node_modules/@prisma/
   ```
   Ensure you have write permissions

2. **Remove existing installation:**
   ```bash
   rm -rf node_modules/@prisma/client
   npm run prisma:link
   ```

3. **Run with appropriate permissions:**
   ```bash
   sudo npm run prisma:link  # Only if necessary
   ```

### 4. Wrong Prisma Client Version

**Error:**
```
Error: Prisma Client has not yet been generated
```

**Solutions:**

1. **Check Prisma version:**
   ```bash
   cd shared-database
   npx prisma --version
   ```

2. **Ensure versions match:**
   - `shared-database/package.json`: `prisma` and `@prisma/client` versions
   - `admin/backend/package.json`: `@prisma/client` version
   
   Should match or be compatible.

3. **Regenerate:**
   ```bash
   cd shared-database
   npm run prisma:generate
   ```

### 5. Missing Models/Types

**Error:**
```
Property 'apiKey' does not exist on type 'PrismaService'
```

**Solutions:**

1. **Check schema has the model:**
   ```bash
   cd shared-database
   grep -n "model ApiKey" prisma/schema.prisma
   ```

2. **Regenerate client:**
   ```bash
   npm run prisma:generate
   ```

3. **Relink:**
   ```bash
   cd admin/backend
   npm run prisma:link
   ```

4. **Restart backend service**

### 6. Decimal Import Error

**Error:**
```
Cannot find module '@prisma/client/runtime/binary'
```

**Solution:**

Change import from:
```typescript
// ❌ Wrong
import { Decimal } from '@prisma/client/runtime/binary';

// ✅ Correct
import { Decimal } from '@prisma/client/runtime/library';
```

### 7. Broken Symlink

**Error:**
```
ENOENT: no such file or directory, stat '.../node_modules/@prisma/client'
```

**Solutions:**

1. **Check if symlink is broken:**
   ```bash
   ls -la node_modules/@prisma/client
   ```
   If red or shows error, it's broken.

2. **Remove and recreate:**
   ```bash
   rm node_modules/@prisma/client
   npm run prisma:link
   ```

### 8. Migration Issues

**Error:**
```
Migration failed to apply
```

**Solutions:**

1. **Check migration status:**
   ```bash
   cd shared-database
   npx prisma migrate status
   ```

2. **Check database connection:**
   ```bash
   echo $DATABASE_URL
   # Or check .env file
   ```

3. **Resolve conflicts:**
   - Review failed migration SQL
   - Fix manually if needed
   - Create new migration to fix

### 9. Multiple Prisma Clients

**Error:**
```
Error: Can't reach database server
```

**Solutions:**

1. **Check for multiple PrismaClient instances:**
   ```typescript
   // ❌ Bad - Creates multiple connections
   const prisma1 = new PrismaClient();
   const prisma2 = new PrismaClient();
   
   // ✅ Good - Use singleton service
   constructor(private prisma: PrismaService) {}
   ```

2. **Ensure PrismaService is global:**
   ```typescript
   @Global()
   @Module({
     providers: [PrismaService],
     exports: [PrismaService],
   })
   export class PrismaModule {}
   ```

### 10. Type Mismatches

**Error:**
```
Type 'X' is not assignable to type 'Y'
```

**Solutions:**

1. **Regenerate types:**
   ```bash
   cd shared-database
   npm run prisma:generate
   ```

2. **Check schema matches code:**
   - Field names (camelCase vs snake_case)
   - Field types
   - Required vs optional

3. **Update code to match schema**

## 🔧 Diagnostic Commands

### Check Setup

```bash
# 1. Verify client exists
cd shared-database
ls -la prisma/generated/client/index.js

# 2. Verify symlink
cd ../admin/backend
ls -la node_modules/@prisma/client

# 3. Check symlink target
readlink -f node_modules/@prisma/client

# 4. Verify TypeScript can resolve
npx tsc --noEmit --skipLibCheck | grep "@prisma/client"
```

### Verify Prisma Installation

```bash
# Check Prisma CLI
cd shared-database
npx prisma --version

# Check generated client version
cat prisma/generated/client/package.json | grep version
```

### Test Database Connection

```bash
cd shared-database
npx prisma db pull --preview-feature
```

## 🐛 Debug Mode

Enable Prisma debug logging:

```typescript
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});
```

Or via environment variable:
```bash
DEBUG=prisma:* npm run start:dev
```

## 📞 Getting Help

If issues persist:

1. **Check Prisma logs:**
   ```bash
   npx prisma --help
   ```

2. **Review Prisma documentation:**
   - [Prisma Troubleshooting](https://www.prisma.io/docs/guides/troubleshooting)
   - [Prisma GitHub Issues](https://github.com/prisma/prisma/issues)

3. **Check project-specific issues:**
   - Review recent schema changes
   - Check migration history
   - Verify environment variables

## 🔄 Reset Everything

**⚠️ Warning**: This will delete all data!

If you need to completely reset:

```bash
# 1. Reset database
cd shared-database
npm run prisma:migrate:reset

# 2. Regenerate client
npm run prisma:generate

# 3. Relink backends
cd ../admin/backend
npm run prisma:link
```

## ✅ Verification Checklist

After setup, verify:

- [ ] Client generated: `ls shared-database/prisma/generated/client/`
- [ ] Symlink exists: `ls -la admin/backend/node_modules/@prisma/client`
- [ ] Types resolve: `npx tsc --noEmit` (no @prisma/client errors)
- [ ] Database connects: Backend starts without connection errors
- [ ] Queries work: Can fetch data from database

