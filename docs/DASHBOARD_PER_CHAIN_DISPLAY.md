# Dashboard Per-Chain Balance Display Guide

## How It Works

The dashboard displays per-chain balances in an **expandable section** within the sGHS Token Balance card.

## Visual Flow

### 1. Initial View (Collapsed)
```
┌─────────────────────────────────────┐
│  sGHS Tokens                        │
│  ₵1,000.00 sGHS                     │
│  ─────────────────────────────────  │
│  1,000 tokens • 1:1 with GHS        │
│                                      │
│  [🔗 View by Chain (2) ▼]          │ ← Clickable button
└─────────────────────────────────────┘
```

### 2. Expanded View (After Clicking)
```
┌─────────────────────────────────────┐
│  sGHS Tokens                        │
│  ₵1,000.00 sGHS                     │
│  ─────────────────────────────────  │
│  1,000 tokens • 1:1 with GHS        │
│                                      │
│  [🔗 View by Chain (2) ▲]          │ ← Expanded
│                                      │
│  BALANCE BY NETWORK                 │
│  ┌───────────────────────────────┐ │
│  │ BA  Base              ₵600.00 │ │
│  │     Chain ID: 8453    60.0%   │ │
│  └───────────────────────────────┘ │
│  ┌───────────────────────────────┐ │
│  │ AR  Arbitrum          ₵400.00 │ │
│  │     Chain ID: 42161   40.0%   │ │
│  └───────────────────────────────┘ │
│  ─────────────────────────────────  │
│  Total: ₵1,000.00                   │
└─────────────────────────────────────┘
```

## Features

### 1. **Collapsible Section**
- Button shows network icon + "View by Chain" + count badge
- Click to expand/collapse
- Smooth animation on open/close

### 2. **Per-Chain Display**
Each chain shows:
- **Chain Icon**: First 2 letters of chain name in a colored badge
- **Chain Name**: Full name (e.g., "Base", "Arbitrum")
- **Chain ID**: For reference
- **Balance**: Formatted currency (e.g., "₵600.00 sGHS")
- **Percentage**: Shows what % of total balance is on this chain

### 3. **Total Summary**
- Shows sum of all per-chain balances at the bottom
- Verifies consistency with aggregate total

## Data Flow

```
Dashboard Page (Server)
  ↓
Fetches /users/balances
  ↓
Returns: {
  token: {
    balance: 1000,  // Total
    perChain: [     // Per-chain breakdown
      { chainId: "8453", chainName: "Base", balance: 600 },
      { chainId: "42161", chainName: "Arbitrum", balance: 400 }
    ]
  }
}
  ↓
BalanceOverviewClient Component
  ↓
Displays:
  - Total balance prominently
  - Expandable per-chain breakdown
```

## Code Location

**File**: `client/frontend/src/app/(main)/platform/dashboard/_components/balance-overview-client.tsx`

**Key Code**:
```typescript
// Get per-chain balances from API response
const perChainBalances = balances?.token?.perChain ?? [];

// Display in collapsible section
{perChainBalances.length > 0 && (
  <Collapsible>
    <CollapsibleTrigger>
      View by Chain ({perChainBalances.length})
    </CollapsibleTrigger>
    <CollapsibleContent>
      {perChainBalances.map((chain) => (
        <ChainBalanceItem chain={chain} />
      ))}
    </CollapsibleContent>
  </Collapsible>
)}
```

## When It Shows

- ✅ **Shows**: When `perChainBalances.length > 0`
- ❌ **Hides**: When no per-chain data available (empty array)
- ℹ️ **Fallback**: Shows "No per-chain balances available" message

## User Experience

1. **User sees total balance** prominently displayed
2. **User clicks "View by Chain"** to see breakdown
3. **User sees each chain** with:
   - Visual chain identifier
   - Balance amount
   - Percentage of total
4. **User can collapse** to hide details

## Benefits

- ✅ **Clear visibility**: Users can see where their tokens are
- ✅ **Non-intrusive**: Collapsed by default, doesn't clutter UI
- ✅ **Informative**: Shows percentage breakdown
- ✅ **Consistent**: Total matches sum of per-chain balances









NEXT_PUBLIC_API_URL="https://client-api.sghs.so/api"
NEXT_PUBLIC_RECAPTCHA="false"
NEXT_PUBLIC_RECAPTCHA_KEY="your-recaptcha-site-key"
SECRET_KEY="6LdpdA0sAAAAAH822KcOa9nEsLxwCEeTlvYuS0IM"