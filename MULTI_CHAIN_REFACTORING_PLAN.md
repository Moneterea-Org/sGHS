# Multi-Chain Balance Refactoring Plan

## Problem Statement

The current system tracks token balances as a single aggregate across all chains. When users mint or redeem on different chains, there's no way to:

1. See balances segregated by chain
2. Know which chain has available balance for redemption
3. Make informed decisions about which chain to use

## Solution Overview

Add per-chain balance tracking while maintaining backward compatibility with aggregate balances.

## Database Changes

### New Model: `TokenBalancePerChain`

- Tracks balances per user per chain
- Mirrors structure of `TokenBalance` but scoped to chain
- Maintains platform-tracked and blockchain-synced balances per chain

### Schema Changes

- Added `TokenBalancePerChain` model
- Added relation from `User` to `TokenBalancePerChain[]`
- Added relation from `TokenBalance` to `TokenBalancePerChain[]`

## Backend Changes

### 1. Balance Service (`client/backend/src/users/user.service.ts`)

**Current:** Returns aggregate balance only
**New:** Return both aggregate and per-chain breakdown

```typescript
{
  fiat: { ... },
  token: {
    balance: 1000, // Total across all chains
    perChain: [
      { chainId: "8453", chainName: "Base", balance: 600 },
      { chainId: "42161", chainName: "Arbitrum", balance: 400 }
    ]
  }
}
```

### 2. Minting Service (`client/backend/src/token-mint/token-mint.service.ts`)

**Current:** Updates only aggregate `TokenBalance`
**New:**

- Update aggregate `TokenBalance` (maintain backward compatibility)
- Update or create `TokenBalancePerChain` for the specific chain
- Ensure atomic updates

### 3. Redemption Service (`client/backend/src/transactions/redeem/redeem.service.ts`)

**Current:** Checks aggregate balance
**New:**

- Check per-chain balance for the selected chain
- Show available balance per chain in preview
- Validate against chain-specific balance

### 4. Token Transaction Service (`client/backend/src/transactions/token-transactions/token-transactions.service.ts`)

**Current:** Updates aggregate balance
**New:**

- Update both aggregate and per-chain balances
- Ensure consistency between aggregate and sum of per-chain

## Frontend Changes

### 1. Balance Types (`client/frontend/src/services/balances.service.ts`)

**Current:**

```typescript
token: {
  balance: number;
  ...
}
```

**New:**

```typescript
token: {
  balance: number; // Total
  perChain: Array<{
    chainId: string;
    chainName: string;
    balance: number;
  }>;
  ...
}
```

### 2. Dashboard Balance Display (`client/frontend/src/app/(main)/platform/dashboard/_components/balance-overview-client.tsx`)

**Current:** Shows only total balance
**New:**

- Show total balance prominently
- Add expandable section showing per-chain breakdown
- Visual indicators for each chain

### 3. Redeem Form (`client/frontend/src/app/(main)/platform/redeem/_components/redeem-form-client.tsx`)

**Current:** Shows total balance, user selects chain
**New:**

- Show available balance per chain
- Chain selection shows balance for each chain
- Disable chains with zero balance
- Clear visual separation between chains

### 4. Mint Form (`client/frontend/src/app/(main)/platform/mint/_components/mint-form-client.tsx`)

**Current:** Shows total balance
**New:**

- Show per-chain balances (for reference)
- After mint, show updated balance for selected chain

## Migration Strategy

### Phase 1: Database Migration

1. Create `TokenBalancePerChain` table
2. Migrate existing data (if any) - calculate per-chain balances from `TokenTransaction` history
3. Set up relations

### Phase 2: Backend Updates

1. Update balance service to return per-chain data
2. Update minting to track per-chain
3. Update redemption to check per-chain
4. Add helper functions for balance calculations

### Phase 3: Frontend Updates

1. Update types and services
2. Update dashboard display
3. Update redeem form
4. Update mint form

### Phase 4: Testing & Validation

1. Test minting on different chains
2. Test redemption with chain-specific balances
3. Verify aggregate balances match sum of per-chain
4. Test edge cases (zero balance, single chain, etc.)

## Implementation Order

1. ✅ Database schema update (TokenBalancePerChain model)
2. ⏳ Backend balance service update
3. ⏳ Backend minting service update
4. ⏳ Backend redemption service update
5. ⏳ Frontend types and services
6. ⏳ Frontend dashboard
7. ⏳ Frontend redeem form
8. ⏳ Frontend mint form

## Backward Compatibility

- Aggregate `TokenBalance` remains for backward compatibility
- Existing API endpoints continue to work
- New per-chain data is additive, not breaking

## Data Consistency

- Aggregate balance = sum of all per-chain balances
- Both updated atomically in transactions
- Validation on updates to ensure consistency
