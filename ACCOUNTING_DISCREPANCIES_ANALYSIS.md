# Accounting Logic Discrepancies Analysis

## Overview

This document analyzes the accounting logic between fiat deposits, minting, and redemption operations across the admin and client backends.

## Key Accounting Entities

### FiatBalance Fields

- `availableBalance`: Current spendable GHS balance
- `pendingBalance`: GHS locked in pending transactions
- `reservedBalance`: GHS held for compliance/disputes
- `lifetimeDeposits`: Total GHS ever deposited
- `lifetimeConverted`: Total GHS converted to sGHS (minting)
- `lifetimeRedemptions`: Total GHS received from redemptions
- `lifetimeFees`: Total fees collected

### FiatLedgerEntry

- Immutable audit trail of all fiat balance changes
- Types: `DEPOSIT`, `MINT_SGHS`, `REDEMPTION`, `REVERSAL`
- Directions: `CREDIT` (money in), `DEBIT` (money out)

---

## 1. FIAT DEPOSIT ACCOUNTING ✅

**Location**: `admin/backend/src/fiat-transactions/fiat-transactions.service.ts`
**Method**: `confirmManualDeposit()`

### Current Implementation

```typescript
// Updates FiatBalance
availableBalance: {
  increment: amountToCredit;
}
pendingBalance: {
  decrement: requestedAmount;
}
lifetimeDeposits: {
  increment: amountToCredit;
}

// Creates FiatLedgerEntry
type: "DEPOSIT";
direction: "CREDIT";
amount: amountToCredit;
```

### Status: ✅ CORRECT

- Properly credits available balance
- Moves from pending to available
- Updates lifetime deposits
- Creates proper ledger entry

---

## 2. MINTING ACCOUNTING ⚠️

**Location**: `client/backend/src/transactions/token-transactions/token-transactions.service.ts`
**Method**: `reserveFundsForMint()`

### Current Implementation

```typescript
// Updates FiatBalance
availableBalance: {
  decrement: amount;
}
balanceVersion: {
  increment: 1;
}

// Creates FiatLedgerEntry
type: "MINT_SGHS";
direction: "DEBIT";
amount: amount;

// Updates TokenBalance (in confirmMintSuccess)
actualBalance: {
  increment: amount;
}
platformMinted: {
  increment: amount;
}
netPlatformBalance: {
  increment: amount;
}
```

### Issues Found

#### ❌ ISSUE #1: Missing `lifetimeConverted` Update

**Problem**: When minting, the `lifetimeConverted` field is NOT being updated.

**Expected Behavior**:

```typescript
lifetimeConverted: {
  increment: amount;
}
```

**Impact**:

- Lifetime statistics are incomplete
- Cannot accurately track total GHS converted to sGHS
- Reporting and analytics will be incorrect

**Fix Required**: Add `lifetimeConverted` increment in `reserveFundsForMint()` method.

---

## 3. REDEMPTION ACCOUNTING ⚠️

**Location**: `admin/backend/src/redeem/redeem.service.ts`
**Methods**:

- `updateRedemptionToPending()` - When sGHS is received
- `completeRedemption()` - When payout is completed

### Current Implementation

#### Phase 1: When sGHS is Received (`updateRedemptionToPending`)

```typescript
// Updates TokenBalance
actualBalance: {
  decrement: amount;
}
platformBurned: {
  increment: amount;
}
netPlatformBalance: {
  decrement: amount;
}

// Creates TokenLedgerEntry
type: "BURN";
direction: "DEBIT";
status: "PENDING";
```

#### Phase 2: When Payout is Completed (`completeRedemption`)

```typescript
// Creates FiatLedgerEntry
type: "REDEMPTION";
direction: "CREDIT";
amount: fiatAmount;
balanceBefore: fiatBalance.availableBalance.toNumber();
balanceAfter: fiatBalance.availableBalance.toNumber(); // No change

// Updates FiatBalance
lifetimeRedemptions: {
  increment: fiatAmount;
}
lifetimeFees: {
  increment: processingFee;
}
```

### Issues Found

#### ⚠️ ISSUE #2: Redemption FiatLedgerEntry Direction Confusion

**Problem**: The FiatLedgerEntry for redemption has direction 'CREDIT', but the balance doesn't change.

**Current Logic**:

- Direction: 'CREDIT' (money going TO user)
- balanceBefore = balanceAfter (no change to platform balance)
- Comment says: "EXTERNAL payout - money goes directly to user's bank/momo"

**Analysis**:

- This is technically correct from an audit trail perspective
- The money goes TO the user (external payout), so CREDIT makes sense
- The balance doesn't change because it's an external transfer, not a platform balance change
- However, this could be confusing for reconciliation

**Recommendation**:

- Keep the current logic (it's correct)
- But add clearer documentation explaining why balanceBefore = balanceAfter
- Consider adding a flag `externalPayout: true` in metadata (already present ✅)

#### ✅ Status: Actually Correct

The redemption accounting is correct. The FiatLedgerEntry is for audit purposes only, and the direction 'CREDIT' correctly represents money going to the user.

---

## Summary of Discrepancies

### Critical Issues

1. **❌ Missing `lifetimeConverted` Update in Minting** ✅ FIXED

   - **Location**: `client/backend/src/transactions/token-transactions/token-transactions.service.ts`
   - **Method**: `reserveFundsForMint()`
   - **Fix**: Add `lifetimeConverted: { increment: amount }` to FiatBalance update
   - **Status**: Fixed - now updates `lifetimeConverted` during minting and reverses it on rollback

2. **❌ Missing `actualBalance` Update in TokenBalancePerChain During Minting** ✅ FIXED
   - **Location**: `client/backend/src/transactions/token-transactions/token-transactions.service.ts`
   - **Method**: `confirmMintSuccess()`
   - **Problem**: When minting tokens, `actualBalance` in `TokenBalancePerChain` was not being updated, only `netPlatformBalance`
   - **Impact**: Frontend shows "No Token Balance Available" even when user has tokens, because the API prioritizes `actualBalance` over `netPlatformBalance`
   - **Fix**: Added `actualBalance: { increment: amount }` to `TokenBalancePerChain` update during mint confirmation
   - **Status**: Fixed - now updates `actualBalance` when tokens are successfully minted on-chain

### Non-Issues (Correctly Implemented)

1. **✅ Fiat Deposit Accounting**: Correct
2. **✅ Redemption Accounting**: Correct (external payout logic is sound)
3. **✅ Token Balance Updates**: Correct for both minting and redemption

---

## Recommended Fixes

### Fix #1: Update `lifetimeConverted` During Minting

**File**: `client/backend/src/transactions/token-transactions/token-transactions.service.ts`
**Method**: `reserveFundsForMint()`
**Line**: ~880

**Current Code**:

```typescript
data: {
  availableBalance: { decrement: amount },
  balanceVersion: { increment: 1 },
},
```

**Fixed Code**:

```typescript
data: {
  availableBalance: { decrement: amount },
  lifetimeConverted: { increment: amount }, // ADD THIS
  balanceVersion: { increment: 1 },
},
```

---

## Testing Recommendations

After implementing fixes:

1. **Test Minting Flow**:

   - Mint sGHS tokens
   - Verify `lifetimeConverted` is incremented
   - Verify FiatLedgerEntry is created correctly
   - Verify TokenBalance is updated correctly

2. **Test Redemption Flow**:

   - Complete a redemption
   - Verify `lifetimeRedemptions` is incremented
   - Verify `lifetimeFees` is incremented
   - Verify FiatLedgerEntry reflects external payout correctly

3. **Test Reconciliation**:
   - Run balance reconciliation
   - Verify all lifetime stats match ledger entries
   - Verify no discrepancies in FiatBalance vs computed balance

---

## Accounting Flow Summary

### Deposit Flow

```
User deposits GHS
  → pendingBalance += amount
  → Admin confirms
  → availableBalance += amount
  → lifetimeDeposits += amount
  → FiatLedgerEntry: DEPOSIT, CREDIT
```

### Minting Flow (FIX NEEDED)

```
User mints sGHS
  → availableBalance -= amount
  → lifetimeConverted += amount ❌ MISSING
  → FiatLedgerEntry: MINT_SGHS, DEBIT
  → TokenBalance: actualBalance += amount, platformMinted += amount
```

### Redemption Flow

```
User sends sGHS to burn wallet
  → TokenBalance: actualBalance -= amount, platformBurned += amount
  → Admin burns tokens
  → Admin completes payout
  → lifetimeRedemptions += fiatAmount
  → lifetimeFees += processingFee
  → FiatLedgerEntry: REDEMPTION, CREDIT (external payout)
```

---

## Notes

- All balance updates use optimistic locking (`balanceVersion`)
- All operations are atomic (within transactions)
- Ledger entries are the source of truth for balance reconciliation
- External payouts (redemptions) don't affect platform balance, only lifetime stats
