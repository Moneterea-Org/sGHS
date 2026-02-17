# Troubleshooting: "No Per-Chain Balances Available"

## Common Causes & Solutions

### 1. Database Migration Not Run ⚠️ **MOST LIKELY**

**Problem**: The `TokenBalancePerChain` table doesn't exist in the database.

**Solution**: Run the migration:
```bash
cd shared-database
npm run prisma:migrate
# When prompted, name it: add_token_balance_per_chain
```

**Verify**:
```bash
# Check if table exists
cd shared-database
npx prisma db execute --stdin <<< "SELECT * FROM token_balances_per_chain LIMIT 1;"
```

### 2. Prisma Client Not Regenerated

**Problem**: Schema changed but Prisma client is outdated.

**Solution**: Regenerate Prisma client:
```bash
cd shared-database
npx prisma generate
```

**Then restart** your backend services.

### 3. No Per-Chain Records Exist

**Problem**: You haven't minted any tokens yet, or existing mints happened before the migration.

**Solution**: 
- **If you have existing tokens**: They're only in the aggregate `TokenBalance` table
- **For new mints**: After migration, new mints will automatically create per-chain records
- **For existing tokens**: You may need to backfill (see below)

**Check existing balances**:
```sql
-- Check aggregate balance
SELECT * FROM token_balances WHERE "userId" = 'your-user-id';

-- Check per-chain balances (should be empty if no mints after migration)
SELECT * FROM token_balances_per_chain WHERE "userId" = 'your-user-id';
```

### 4. Backend Service Error

**Problem**: Backend is throwing an error when querying per-chain balances.

**Check logs**:
- Look for errors in backend console
- Check for "table does not exist" errors
- Verify Prisma client includes `tokenBalancePerChain` model

**Solution**: The code now gracefully handles missing table (returns empty array).

## Diagnostic Steps

### Step 1: Verify Migration
```bash
cd shared-database
npx prisma migrate status
```

Should show migration as applied.

### Step 2: Check Database Schema
```bash
cd shared-database
npx prisma db execute --stdin <<< "\d token_balances_per_chain"
```

Should show the table structure.

### Step 3: Check API Response
Open browser DevTools → Network tab → Find `/users/balances` request → Check response:

**Expected**:
```json
{
  "token": {
    "balance": 1000,
    "perChain": [
      {
        "chainId": "8453",
        "chainName": "Base",
        "balance": 600,
        ...
      }
    ]
  }
}
```

**If `perChain` is empty array `[]`**:
- Migration not run, OR
- No per-chain records exist yet

### Step 4: Test Minting
After migration, try minting tokens:
1. Go to mint page
2. Select a chain
3. Mint some tokens
4. Check dashboard again

New mints should create per-chain records.

## Backfilling Existing Balances (Optional)

If you have existing tokens but no per-chain records, you can backfill:

```sql
-- This would need to be done based on your TokenTransaction history
-- Example: Create per-chain records from transaction history

-- For each chain where user has minted:
INSERT INTO token_balances_per_chain (
  id, "userId", "chainId", 
  "platformMinted", "platformBurned", "netPlatformBalance",
  "actualBalance", "balanceVersion", "createdAt", "updatedAt"
)
SELECT 
  gen_random_uuid(),
  tt."userId",
  tt."chainId",
  COALESCE(SUM(CASE WHEN tt.type = 'MINT' THEN tt.amount ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN tt.type = 'BURN' THEN tt.amount ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN tt.type = 'MINT' THEN tt.amount ELSE -tt.amount END), 0),
  COALESCE(SUM(CASE WHEN tt.type = 'MINT' THEN tt.amount ELSE -tt.amount END), 0),
  0,
  NOW(),
  NOW()
FROM token_transactions tt
WHERE tt."userId" = 'your-user-id'
  AND tt.type IN ('MINT', 'BURN')
GROUP BY tt."userId", tt."chainId";
```

**⚠️ Warning**: Only run this if you understand the implications. Test on a development database first.

## Quick Fix Checklist

- [ ] Run database migration: `cd shared-database && npm run prisma:migrate`
- [ ] Regenerate Prisma client: `cd shared-database && npx prisma generate`
- [ ] Restart backend services
- [ ] Check browser console for errors
- [ ] Check Network tab - verify API response includes `perChain` array
- [ ] Try minting new tokens (after migration) to create per-chain records
- [ ] Verify table exists: `SELECT * FROM token_balances_per_chain LIMIT 1;`

## Expected Behavior

**After migration + new mint**:
- ✅ Dashboard shows "View by Chain" button
- ✅ Clicking shows per-chain breakdown
- ✅ Each chain shows balance and percentage

**Before migration or with old data**:
- ❌ Shows "No per-chain balances available"
- ✅ Total balance still works (aggregate)

## Still Not Working?

1. **Check backend logs** for errors
2. **Verify Prisma schema** includes `TokenBalancePerChain` model
3. **Check database** directly: `SELECT * FROM token_balances_per_chain;`
4. **Test API directly**: `curl http://localhost:40003/api/users/balances` (with auth)
5. **Verify frontend** is using the correct data path: `balances?.token?.perChain`

