# Migration Guide

This guide explains how to work with database migrations in the shared database setup.

## 📋 Overview

Migrations are managed centrally in `shared-database/prisma/migrations/`. All backend services use the same database, so migrations are applied once and shared across all services.

## 🔄 Creating Migrations

### Step 1: Modify Schema

Edit `prisma/schema.prisma`:

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  firstName String
  lastName  String
  // Add new field
  phone     String?  // New optional field
  createdAt DateTime @default(now())
}
```

### Step 2: Create Migration

```bash
cd shared-database
npm run prisma:migrate
```

This will:
1. Prompt for a migration name
2. Create a migration file in `prisma/migrations/`
3. Apply the migration to your database
4. Regenerate the Prisma client

**Example:**
```bash
$ npm run prisma:migrate
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "sghs", schema "public" at "localhost:5432"

✔ Enter a name for the new migration: add_phone_to_user
```

### Step 3: Verify Migration

Check the migration file:

```bash
ls -la prisma/migrations/
```

You should see a new folder like:
```
20240101120000_add_phone_to_user/
  └── migration.sql
```

## 📝 Migration Files

### Structure

Each migration contains:
- `migration.sql`: SQL statements to apply the changes
- Migration folder name: `{timestamp}_{name}/`

### Example Migration

```sql
-- AlterTable
ALTER TABLE "users" ADD COLUMN "phone" TEXT;
```

## 🚀 Applying Migrations

### Development

Migrations are automatically applied when you run:

```bash
npm run prisma:migrate
```

### Production

Use the deploy command:

```bash
npm run prisma:migrate:deploy
```

This applies pending migrations without prompting.

**⚠️ Important**: Always test migrations in development first!

## 🔙 Rolling Back Migrations

### Manual Rollback

1. **Create a new migration** that reverses the changes:

```prisma
// Remove the field you added
model User {
  // phone String?  // Commented out or removed
}
```

2. **Create migration:**
```bash
npm run prisma:migrate
# Name: remove_phone_from_user
```

### Reset Database (Development Only)

**⚠️ Warning**: This deletes all data!

```bash
npm run prisma:migrate:reset
```

This will:
1. Drop the database
2. Create a new database
3. Apply all migrations
4. Run seed scripts (if configured)

## 📊 Migration Status

### Check Migration Status

```bash
npx prisma migrate status
```

**Output:**
```
Database schema is up to date!

Following migrations have been applied:

migrations/
  └── 20240101120000_add_phone_to_user/
```

### List All Migrations

```bash
ls -la prisma/migrations/
```

## 🔍 Migration Best Practices

### 1. Descriptive Names

```bash
# ✅ Good
add_phone_to_user
create_wallet_table
add_index_to_user_email

# ❌ Bad
update
fix
changes
```

### 2. Small, Focused Migrations

```bash
# ✅ Good - One change per migration
add_phone_to_user
add_address_to_user

# ❌ Bad - Multiple unrelated changes
add_fields_to_user
```

### 3. Test Before Committing

```bash
# 1. Create migration
npm run prisma:migrate

# 2. Test your application
npm run start:dev

# 3. Verify database state
npm run prisma:studio

# 4. Commit if everything works
git add prisma/migrations/
git commit -m "Add phone field to User model"
```

### 4. Review SQL Before Applying

Always review the generated SQL:

```bash
# After creating migration, check the SQL
cat prisma/migrations/20240101120000_add_phone_to_user/migration.sql
```

## 🛠️ Common Migration Scenarios

### Adding a Field

```prisma
model User {
  // ... existing fields
  phone String?  // Add this
}
```

```bash
npm run prisma:migrate
# Name: add_phone_to_user
```

### Removing a Field

```prisma
model User {
  // ... existing fields
  // phone String?  // Remove this
}
```

```bash
npm run prisma:migrate
# Name: remove_phone_from_user
```

### Adding a Relation

```prisma
model User {
  // ... existing fields
  wallet Wallet?  // Add relation
}

model Wallet {
  id     String @id @default(cuid())
  userId String @unique
  user   User   @relation(fields: [userId], references: [id])
}
```

```bash
npm run prisma:migrate
# Name: add_wallet_relation_to_user
```

### Changing Field Type

```prisma
model User {
  // Before: age Int?
  // After:
  age String?  // Changed type
}
```

**⚠️ Warning**: This may cause data loss. Consider:
1. Creating a new field
2. Migrating data
3. Removing old field

### Adding an Index

```prisma
model User {
  email String @unique
  // ...
  
  @@index([email])  // Add index
}
```

```bash
npm run prisma:migrate
# Name: add_index_to_user_email
```

## 🔄 Schema Push (Development Only)

For rapid prototyping, you can push schema changes without migrations:

```bash
npm run prisma:push
```

**⚠️ Warning**: 
- Only use in development
- Doesn't create migration files
- Can't be tracked in version control
- Use migrations for production

## 📦 Migration in CI/CD

### Pre-deployment

```bash
# 1. Generate client
npm run prisma:generate

# 2. Apply migrations
npm run prisma:migrate:deploy
```

### Example GitHub Actions

```yaml
- name: Run migrations
  run: |
    cd shared-database
    npm install
    npm run prisma:migrate:deploy
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

## 🚨 Troubleshooting

### Migration Conflicts

If migrations conflict:

1. **Check migration status:**
   ```bash
   npx prisma migrate status
   ```

2. **Resolve conflicts manually:**
   - Edit conflicting migration files
   - Or reset and recreate

### Failed Migration

If a migration fails:

1. **Check the error message**
2. **Fix the schema or migration SQL**
3. **Create a new migration** to fix the issue

### Database Out of Sync

If database doesn't match schema:

```bash
# Check status
npx prisma migrate status

# Reset (development only!)
npm run prisma:migrate:reset
```

## 📚 Additional Resources

- [Prisma Migrate Documentation](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [Migration Best Practices](https://www.prisma.io/docs/guides/migrate/production-troubleshooting)

