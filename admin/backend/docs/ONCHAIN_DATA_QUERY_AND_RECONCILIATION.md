# Onchain Data Query & Reconciliation Guide

## Overview

This document explains how onchain data is queried for the admin dashboard and how reconciliation between onchain and offchain data is performed.

The implementation uses a **hybrid model**:

- **Direct chain queries** for critical real-time contract state.
- **Database/indexed records** for historical analytics and fast aggregation.

This balances correctness (live chain state) and performance (DB analytics).

---

## Implementation Locations

- Dashboard query logic:
  - `admin/backend/src/dashboard/dashboard.service.ts`
- Reconciliation scheduler and persistence:
  - `admin/backend/src/reconciliation/reconciliation.service.ts`
- Reconciliation table schema:
  - `admin/backend/prisma/schema.prisma` (model: `ReconciliationRun`)
- Module registration:
  - `admin/backend/src/reconciliation/reconciliation.module.ts`
  - `admin/backend/src/app.module.ts`

---

## Onchain Data Query Design (Dashboard)

## High-level flow

`DashboardService.getDashboardData()` calls `getOnchainChains()` in parallel with other dashboard sections.

Inside `getOnchainChains()` for each chain:

1. Reads DB aggregates for per-chain analytics:
   - `tokenBalancePerChain` for balances/minted/burned/discrepancy.
   - `tokenTransaction` for 24h/7d mint/burn volumes and last mint/burn timestamps.
2. Calls `getLiveOnchainState(chainId)` for live contract state.
3. Merges results into a single chain response used by frontend.

## Live chain reads

`getLiveOnchainState(chainId)` uses:

- `ChainConfigService` to get RPC URL.
- `TokenConfigService` to get contract address and token decimals.
- ABI methods:
  - `paused()`
  - `totalSupply()`
  - `minterAllowance(address)`
- Active burn wallet address from DB to evaluate allowance.

## Timeout and fallback

`ONCHAIN_QUERY_TIMEOUT_MS = 5000` is applied with `Promise.race`.

If live query fails (timeout/RPC/config error):

- Dashboard does **not** fail.
- Fallback values are used:
  - DB-derived circulating supply.
  - `paused` and `remainingMintAllowance` default from fallback path.

This preserves dashboard availability under RPC instability.

---

## Field-level Data Source Mapping

### Live onchain-derived (preferred)

- `circulatingSupply` (from `totalSupply()` when available)
- `paused` (from `paused()`)
- `remainingMintAllowance` (from `minterAllowance(burnWallet)`)

### DB/indexed-derived

- `totalMinted`
- `totalBurned`
- `mintVolume24h`
- `burnVolume24h`
- `mintVolume7d`
- `burnVolume7d`
- `lastMintAt`
- `lastBurnAt`
- discrepancy-based drift inputs

### Computed fields

- `driftPercent`
- `parity`

These are computed from discrepancy and active supply value (live supply if available, otherwise DB fallback).

---

## Reconciliation Logic

## Schedule

`ReconciliationService` runs with cron:

- `0 */5 * * * *` (every 5 minutes)

## What it checks per active chain

1. **SUPPLY check**
   - Onchain: `totalSupply()`
   - Offchain: sum of `tokenBalancePerChain.netPlatformBalance`
   - Delta: `onchain - offchain`
   - Status:
     - `MATCH` if `|delta| <= 0.01`
     - `MISMATCH` otherwise

2. **INDEXER_LAG check**
   - Onchain: current `provider.getBlockNumber()`
   - Offchain/indexed: max `tokenTransaction.blockNumber` where status in `COMPLETED`, `CONFIRMED`
   - Delta: block lag
   - Status:
     - `MATCH` if lag `<= 20`
     - `MISMATCH` otherwise

On errors, a `FAILED` reconciliation run is recorded.

---

## Reconciliation Table

Model: `ReconciliationRun` (table: `reconciliation_runs`)

Key fields:

- `chainId`
- `checkType` (`SUPPLY`, `INDEXER_LAG`)
- `onchainValue`
- `offchainValue`
- `delta`
- `status` (`MATCH`, `MISMATCH`, `HEALED`, `FAILED`)
- `detectedAt`
- `resolvedAt`
- `resolutionNote`
- `metadata` (JSON)

Indexes:

- `chainId`
- `checkType`
- `status`
- `detectedAt` (desc)

---

## Operational Runbook

## 1) Apply schema changes

From `admin/backend`:

- `npm run prisma:generate`
- `npm run prisma:push`

If `prisma:push` fails:

- Verify `DATABASE_URL`
- Ensure DB is reachable and credentials are valid
- Retry push after DB connectivity is confirmed

## 2) Verify scheduler is active

- Start backend (`npm run start:dev` or `npm run start`)
- Wait 5+ minutes
- Confirm new rows appear in `reconciliation_runs`

## 3) Basic inspection query

```sql
SELECT
  "chainId",
  "checkType",
  "status",
  "delta",
  "detectedAt"
FROM reconciliation_runs
ORDER BY "detectedAt" DESC
LIMIT 50;
```

---

## Alerting Recommendations

Raise alerts when:

- consecutive `FAILED` runs per chain exceed threshold
- `SUPPLY` remains `MISMATCH` for N runs
- `INDEXER_LAG` remains above threshold for N runs

Suggested first thresholds:

- supply mismatch > 3 consecutive runs
- indexer lag mismatch > 3 consecutive runs
- any chain with no successful run for > 30 minutes

---

## Known Limitations

- Reconciliation currently records and monitors; no automatic healing is implemented yet.
- `recordReconciliationRun` uses raw SQL insert for compatibility with current Prisma typing setup.
- Thresholds are fixed constants in service and not yet configuration-driven.

---

## Next Improvements

1. Add API endpoint to view latest reconciliation status and mismatches.
2. Add auto-healing job for deterministic cases (e.g., re-index affected range on lag).
3. Move thresholds to environment/config.
4. Add chain-level health dashboard cards (last run, mismatch rate, lag trend).
