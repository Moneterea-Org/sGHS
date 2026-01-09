# Redemption Flow Refactoring Plan

## Current Issues Identified

### 1. **Component Architecture Issues**

- ❌ Duplicate component: `blockchain-fiat-account-selection.tsx` exists but unused
- ❌ Inconsistent step components (some separate, some inline)
- ❌ Too much logic in main form component (520 lines)
- ❌ Mixed concerns: form state, API calls, navigation all in one component

### 2. **State Management Problems**

- ❌ Multiple form instances (`amountForm`, `form`) causing confusion
- ❌ Complex `useEffect` chains for syncing state
- ❌ Manual state synchronization between forms
- ❌ Balance state duplicated in multiple places

### 3. **Missing User Experience Features**

- ❌ No wallet selection step (wallet auto-selected, user can't see/change it)
- ❌ No "Max" button to fill maximum balance
- ❌ No quick amount buttons (25%, 50%, 75%, 100%)
- ❌ No progress indicator showing current step
- ❌ Hardcoded fee estimates (0.99, 1%) instead of real-time calculation

### 4. **Data Fetching Issues**

- ❌ Each step component fetches data independently
- ❌ No data prefetching/caching
- ❌ Multiple API calls for same data (chains, fiat accounts)
- ❌ Wallet fetched only when needed (should be earlier)

### 5. **Error Handling & Validation**

- ❌ Validation logic scattered across multiple places
- ❌ Error states reference old step names
- ❌ No validation feedback until submission
- ❌ Missing error boundaries

### 6. **Code Quality Issues**

- ❌ Hardcoded values (fees, exchange rates)
- ❌ Inconsistent error messages
- ❌ No TypeScript strict typing in some areas
- ❌ Missing loading states for async operations

## Proposed Refactoring

### Phase 1: Component Architecture

#### 1.1 Create Unified Step System

```typescript
// New structure:
redeem/
├── _components/
│   ├── redeem-flow.tsx              // Main orchestrator
│   ├── steps/
│   │   ├── chain-selection-step.tsx      // ✅ Already exists
│   │   ├── amount-input-step.tsx         // NEW: Dedicated amount step
│   │   ├── wallet-selection-step.tsx     // NEW: Let user choose wallet
│   │   ├── fiat-account-step.tsx         // ✅ Already exists (rename)
│   │   ├── review-step.tsx               // ✅ Already exists (rename)
│   │   └── confirmation-step.tsx         // NEW: Show burn address
│   ├── shared/
│   │   ├── step-progress.tsx             // NEW: Progress indicator
│   │   ├── balance-display.tsx           // NEW: Reusable balance card
│   │   └── fee-calculator.tsx            // NEW: Real-time fee calculation
│   └── hooks/
│       ├── use-redeem-flow.ts            // NEW: Centralized state management
│       └── use-redeem-data.ts            // NEW: Data fetching hooks
```

#### 1.2 Remove Duplicate Components

- ❌ Delete `blockchain-fiat-account-selection.tsx` (unused)
- ✅ Keep separate step components for better separation of concerns

### Phase 2: State Management

#### 2.1 Create Centralized State Hook

```typescript
// use-redeem-flow.ts
interface RedeemFlowState {
  // Step management
  currentStep: RedeemStep;
  canGoNext: boolean;
  canGoBack: boolean;

  // Selection state
  selectedChain: Chain | null;
  selectedWallet: Wallet | null;
  selectedFiatAccount: FiatAccount | null;
  amount: number;

  // Computed values
  availableBalance: number;
  fees: FeeCalculation;
  estimatedReceive: number;

  // Actions
  setChain: (chain: Chain) => void;
  setWallet: (wallet: Wallet) => void;
  setFiatAccount: (account: FiatAccount) => void;
  setAmount: (amount: number) => void;
  nextStep: () => void;
  previousStep: () => void;
  validateStep: () => ValidationResult;
}
```

#### 2.2 Single Form Instance

- Use one form with conditional fields based on step
- Remove `amountForm` - use single `redeemForm`

### Phase 3: Enhanced User Experience

#### 3.1 Add Wallet Selection Step

```typescript
// wallet-selection-step.tsx
- Show all verified wallets for selected chain
- Display wallet balance if available
- Allow user to select which wallet to use
- Show wallet address and label
```

#### 3.2 Enhanced Amount Input

```typescript
// amount-input-step.tsx
Features:
- "Max" button to fill maximum balance
- Quick amount buttons: 25%, 50%, 75%, 100%
- Real-time fee calculation display
- Balance validation with helpful messages
- Currency formatting
```

#### 3.3 Progress Indicator

```typescript
// step-progress.tsx
Shows:
- Current step (highlighted)
- Completed steps (checkmarks)
- Remaining steps (grayed out)
- Step names: Chain → Amount → Wallet → Account → Review
```

#### 3.4 Real-Time Fee Calculation

```typescript
// fee-calculator.tsx
- Fetch actual fee structure from API
- Calculate fees in real-time as amount changes
- Show breakdown: amount, fee, net receive
- Update when chain/fiat account changes
```

### Phase 4: Data Fetching Optimization

#### 4.1 Prefetch Data

```typescript
// use-redeem-data.ts
- Prefetch chains, wallets, fiat accounts on mount
- Cache data using React Query
- Invalidate cache on mutations
- Parallel fetching where possible
```

#### 4.2 Data Hooks

```typescript
// Separate hooks for each data type
useChains(); // Get active chains
useWallets(chainId); // Get wallets for chain
useFiatAccounts(); // Get user's fiat accounts
useFeeStructure(); // Get current fee structure
```

### Phase 5: Validation & Error Handling

#### 5.1 Centralized Validation

```typescript
// validation.ts
- Chain validation: has balance, is active
- Amount validation: min/max, sufficient balance
- Wallet validation: verified, active, matches chain
- Fiat account validation: active, belongs to user
- Limits validation: single/daily/monthly limits
```

#### 5.2 Better Error Messages

```typescript
// Error messages should be:
- Specific: "You have 100 sGHS on Base, but 0 on Arbitrum"
- Actionable: "Select a different chain or mint on Arbitrum first"
- Contextual: Show available options when validation fails
```

### Phase 6: Code Quality Improvements

#### 6.1 Remove Hardcoded Values

```typescript
// Before:
const fee = amount * 0.99; // ❌ Hardcoded

// After:
const feeStructure = await getFeeStructure();
const fee = calculateFee(amount, feeStructure); // ✅ Dynamic
```

#### 6.2 Type Safety

```typescript
// Strict typing for all:
- Step transitions
- Form data
- API responses
- Validation results
```

#### 6.3 Loading States

```typescript
// Add loading states for:
- Data fetching
- Form submission
- Step transitions
- Validation checks
```

## Implementation Priority

### High Priority (Must Have)

1. ✅ Fix error handling (remove old step references)
2. ✅ Add wallet selection step
3. ✅ Centralize state management
4. ✅ Remove duplicate components
5. ✅ Add "Max" button and quick amount buttons

### Medium Priority (Should Have)

6. ✅ Add progress indicator
7. ✅ Real-time fee calculation
8. ✅ Optimize data fetching
9. ✅ Better validation feedback

### Low Priority (Nice to Have)

10. ✅ Enhanced error messages
11. ✅ Loading state improvements
12. ✅ Type safety improvements

## New Flow Structure

```
Step 1: Chain Selection
  - Show chains with balances
  - User selects chain
  → Next: Amount Input

Step 2: Amount Input
  - Show selected chain balance
  - Input amount with validation
  - Quick buttons: 25%, 50%, 75%, 100%, Max
  - Real-time fee calculation
  → Next: Wallet Selection

Step 3: Wallet Selection (NEW)
  - Show verified wallets for selected chain
  - User selects wallet
  - Show wallet address and label
  → Next: Fiat Account

Step 4: Fiat Account Selection
  - Show user's fiat accounts
  - User selects account
  → Next: Review

Step 5: Review
  - Show all selections
  - Show calculated fees
  - Show timeline
  → Next: Confirmation

Step 6: Confirmation (NEW)
  - Show burn address
  - Show instructions
  - Show QR code (optional)
  - Copy address button
  → Complete
```

## Benefits of Refactoring

1. **Better UX**: Users can see and control all selections
2. **Clearer Flow**: Each step has single responsibility
3. **Easier Maintenance**: Separated concerns, easier to test
4. **Better Performance**: Optimized data fetching
5. **Type Safety**: Strict TypeScript throughout
6. **Error Handling**: Centralized, consistent error messages
7. **Extensibility**: Easy to add new steps or features

## Migration Strategy

1. **Phase 1**: Create new components alongside old ones
2. **Phase 2**: Migrate state management to new hook
3. **Phase 3**: Replace old components one by one
4. **Phase 4**: Remove old code and clean up
5. **Phase 5**: Add enhancements (progress, quick buttons, etc.)

## Testing Checklist

- [ ] All steps work correctly
- [ ] State persists when navigating back/forward
- [ ] Validation works at each step
- [ ] Error handling shows helpful messages
- [ ] Loading states appear correctly
- [ ] Data fetching is optimized
- [ ] Mobile responsive
- [ ] Accessibility (keyboard navigation, screen readers)
