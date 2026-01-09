# Prisma Schema Architecture - How It Works

## 🏗️ Directory Structure

```
sGHS/
├── shared-database/                    ← 🎯 SOURCE OF TRUTH (Edit here!)
│   └── prisma/
│       ├── schema.prisma               ← Main schema file
│       └── migrations/
│
├── admin/backend/
│   └── shared-database/                ← 📋 SYNCED COPY (Don't edit directly!)
│       └── prisma/
│           ├── schema.prisma           ← Auto-synced from root
│           └── migrations/             ← Auto-synced from root
│
└── client/backend/
    └── shared-database/                ← 📋 SYNCED COPY (Don't edit directly!)
        └── prisma/
            ├── schema.prisma           ← Auto-synced from root
            └── migrations/             ← Auto-synced from root
```

## 🔄 How Schema Updates Work

### ✅ Correct Workflow:

1. **Edit the ROOT schema:**
   ```bash
   # Edit this file:
   shared-database/prisma/schema.prisma
   ```

2. **Sync to both backends:**
   ```bash
   # This copies root → admin/backend/shared-database/
   #              root → client/backend/shared-database/
   node scripts/sync-shared-database.js
   ```

3. **Result:**
   - ✅ Both `admin/backend/shared-database/prisma/schema.prisma`
   - ✅ And `client/backend/shared-database/prisma/schema.prisma`
   - ✅ Are now identical to the root schema

### ❌ Wrong Workflow (Don't Do This):

```bash
# DON'T edit backend copies directly:
admin/backend/shared-database/prisma/schema.prisma  # ❌ Don't edit here!
client/backend/shared-database/prisma/schema.prisma  # ❌ Don't edit here!
```

**Why?** Because:
- Changes won't sync to the other backend
- Changes will be overwritten on next sync
- You'll lose your changes

## 🎯 Key Points

### 1. Single Source of Truth
- **ONLY** edit: `shared-database/prisma/schema.prisma` (root)
- Backend copies are **read-only** (synced automatically)

### 2. Automatic Sync
- Pre-commit hook runs sync automatically
- Or run manually: `node scripts/sync-shared-database.js`

### 3. Both Backends Always Match
- When you edit root and sync:
  - ✅ Admin backend gets updated schema
  - ✅ Client backend gets updated schema
  - ✅ Both are identical

### 4. Shared Prisma Client
- Generated from: `shared-database/prisma/schema.prisma`
- Location: `shared-database/prisma/generated/client/`
- Both backends link to this via symlinks:
  - `admin/backend/node_modules/@prisma/client` → `shared-database/prisma/generated/client`
  - `client/backend/node_modules/@prisma/client` → `shared-database/prisma/generated/client`

## 📝 Example: Adding a New Model

### Step 1: Edit Root Schema
```bash
# Edit the source of truth
vim shared-database/prisma/schema.prisma

# Add your model:
model NewModel {
  id   String @id @default(uuid())
  name String
}
```

### Step 2: Create Migration (in root)
```bash
cd shared-database
npm run prisma:migrate
# Creates migration in shared-database/prisma/migrations/
```

### Step 3: Generate Client (in root)
```bash
cd shared-database
npm run prisma:generate
# Generates client in shared-database/prisma/generated/client/
```

### Step 4: Sync to Backends
```bash
# From repository root
node scripts/sync-shared-database.js
```

### Step 5: Link Backends (automatic on npm install)
```bash
cd admin/backend
npm install  # Automatically runs prisma:link

cd client/backend
npm install  # Automatically runs prisma:link
```

### Result:
- ✅ Both backends have updated schema
- ✅ Both backends have new migration
- ✅ Both backends link to updated client
- ✅ Both backends can use `NewModel` in code

## 🔍 Verification

### Check if schemas are in sync:
```bash
# Compare root with admin
diff shared-database/prisma/schema.prisma admin/backend/shared-database/prisma/schema.prisma

# Compare root with client
diff shared-database/prisma/schema.prisma client/backend/shared-database/prisma/schema.prisma

# Should show no differences (or only formatting)
```

## ⚠️ Important Notes

1. **Never edit backend copies directly** - They're synced copies
2. **Always edit root schema** - `shared-database/prisma/schema.prisma`
3. **Always sync after changes** - Run sync script or rely on pre-commit hook
4. **Both backends share the same database** - Same schema = same database structure

## 🎯 Summary

**Question:** Does updating one backend's shared-database affect both?

**Answer:** 
- ✅ **YES** - If you edit the **ROOT** `shared-database/prisma/schema.prisma` and sync
- ❌ **NO** - If you edit a backend copy directly (don't do this!)

**Best Practice:**
1. Edit root: `shared-database/prisma/schema.prisma`
2. Sync: `node scripts/sync-shared-database.js`
3. Both backends get the update automatically

