# Changelog

All notable changes to the sGHS project will be documented in this file.

## [Recent Changes] - 2025-12-30

### Commit 467828fe - Refactor LimitsService and TierCard components for improved data handling and UI consistency
**Date:** December 30, 2025

#### Backend Changes
- **Fixed LimitsService validation** (`admin/backend/src/limits/limits.service.ts`)
  - Updated `updateTierLimits` method to filter and only allow valid fields when creating or updating `KycTierLimit` records
  - Prevents Prisma validation errors by rejecting invalid fields like `singleTransaction`, `dailyTransaction`, and `monthlyTransaction`
  - Only allows valid fields: `singleMint`, `dailyMint`, `monthlyMint`, `singleRedemption`, `dailyRedemption`, `monthlyRedemption`, `minimumDeposit`, and `isActive`
  - Enhances data integrity and prevents 500 errors when updating tier limits

#### Frontend Changes
- **Fixed TierCard component** (`admin/frontend/src/app/(main)/platform/management/tier/_components/tier-card.tsx`)
  - Added nullish coalescing operator (`?? 0`) to all `toLocaleString()` calls for tier limit values
  - Prevents `TypeError: Cannot read properties of undefined (reading 'toLocaleString')` runtime errors
  - Ensures consistent UI rendering even when tier details are undefined or null

- **Improved MintForm error handling** (`client/frontend/src/app/(main)/platform/mint/_components/mint-form.tsx`)
  - Removed redundant generic error toast that was duplicating API error messages
  - Now only displays specific API error messages (e.g., "Amount exceeds single mint limit")
  - Improves user feedback by showing clear, actionable error messages

- **Updated domain references** (Multiple files)
  - Updated email and website links across various components to reflect the new domain
  - Modified footer, header, and contact components to use correct domain URLs

#### Website Changes
- Removed Docker development files and configurations
- Updated package dependencies

---

### Commit 8e1e5d4a - Add BNB Smart Chain options and enhance RedeemSuccessClient layout
**Date:** December 30, 2025

#### Admin Frontend Changes
- **Added BNB Smart Chain support** (`admin/frontend/src/app/(main)/platform/management/redeem/burn-addresses/_components/add-burn-wallet-dialog.tsx`)
  - Added BNB Smart Chain Mainnet (chain ID: 56) to chain options
  - Added BNB Smart Chain Testnet (chain ID: 97) to chain options
  - Enables users to configure burn addresses for BNB Smart Chain networks

#### Client Frontend Changes
- **Simplified RedeemSuccessClient** (`client/frontend/src/app/(main)/platform/redeem/[redeemId]/success/_components/redeem-success-client.tsx`)
  - Reduced component complexity from 488 lines to 145 lines (70% reduction)
  - Simplified UI to a single card with essential information only
  - Removed unnecessary details like redemption ID display
  - Reduced card size and moved it higher on the page
  - Increased font sizes for better readability
  - Added pulse indicator animation for "Monitoring blockchain" status messages
  - Updated language to past/present tense for completed actions (e.g., "Amount Sent" instead of "Amount to Send")
  - Improved visual hierarchy and user experience

- **Fixed hydration mismatch** (`client/frontend/src/app/(main)/platform/redeem/_components/redeem-form.tsx`)
  - Fixed hydration error by initializing `currentBalance` from server-provided `initialStats` or `availableBalance`
  - Added `useEffect` hook to update balance from React Query data after component mounts
  - Ensures server and client render the same initial balance value

---

### Commit c38f260a - Add loading state management to LoginForm component
**Date:** December 29, 2025

#### Client Frontend Changes
- **Enhanced LoginForm** (`client/frontend/src/app/(main)/auth/_components/login/login-form.tsx`)
  - Introduced `useState` to manage loading state during login submissions
  - Prevents users from clicking the login button multiple times while a request is pending
  - Button remains disabled with spinner visible until request completes (success or error)
  - Combined `isPending` (from React Query) and `isProcessing` (local state) to control button state
  - Re-enables button only on error, keeping it disabled during successful redirect
  - Improves user experience by providing clear visual feedback during authentication

---

### Commit 634af1b1 - Update domain setting in AuthService for cookie handling
**Date:** December 29, 2025

#### Client Backend Changes
- **Fixed cookie domain configuration** (`client/backend/src/auth/auth.service.ts`)
  - Uncommented the domain setting (`domain: 'sghs.so'`) in cookie configuration
  - Ensures proper cookie handling for cross-domain requests during logout and session termination
  - Enables consistent cookie management across subdomains (app.sghs.so, admin.sghs.so, etc.)
  - Fixes issues with session persistence and logout functionality

---

### Commit 11bd199a - Refactor authentication and session management settings
**Date:** December 29, 2025

#### Backend Changes
- **Updated authentication configuration** (`client/backend/src/auth/auth.service.ts`)
  - Initially commented out domain setting for flexibility (later re-enabled in commit 634af1b1)
  - Improved cookie handling configuration

- **Updated session guard** (`client/backend/src/sucurity-guards/guards/session-auth.guard.ts`)
  - Adjusted domain settings for enhanced flexibility

#### Frontend Changes
- **Removed sensitive files**
  - Deleted `.env.local` file to eliminate sensitive information and streamline environment configuration

- **Updated layout settings** (`client/frontend/src/app/(main)/platform/layout.tsx`)
  - Changed default content layout from "centered" to "full-width"
  - Improved styling and responsiveness

- **Added transaction history features**
  - Created new deposits history page (`client/frontend/src/app/(main)/platform/stats/deposits-history/page.tsx`)
  - Created new mints history page (`client/frontend/src/app/(main)/platform/stats/mints-history/page.tsx`)
  - Created new redemption history page (`client/frontend/src/app/(main)/platform/stats/redemption-history/page.tsx`)
  - Added React Query hooks:
    - `use-mints-history.ts` - Hook for fetching mints history
    - `use-redemption-history.ts` - Hook for fetching redemption history
  - Enhanced transaction history service with new methods:
    - `getMintsHistory()` - Fetches mint transactions from `/transactions/token/mints`
    - `getRedemptionHistory()` - Fetches redemption transactions from `/transactions/redeem/redemptions`
    - Updated `getTransactionHistory()` to use `/transactions/fiat/deposits` endpoint
  - Implemented client-side pagination for transaction history

- **Code cleanup**
  - Removed entire `platform_old` directory containing outdated components and pages
  - Deleted 138 files totaling over 25,000 lines of deprecated code
  - Removed old transaction history, deposit, mint, redeem, KYC, and dashboard components
  - Improved codebase maintainability and reduced technical debt

- **Updated dependencies**
  - Added new dependencies in `package.json` and `bun.lock`
  - Updated package versions for enhanced functionality

---

## Summary of Improvements

### Bug Fixes
- Fixed Prisma validation errors in LimitsService when updating tier limits
- Fixed runtime TypeError in TierCard component for undefined tier values
- Fixed hydration mismatch in RedeemForm component
- Fixed duplicate error messages in MintForm
- Fixed cookie domain configuration for cross-domain authentication

### Features
- Added BNB Smart Chain (Mainnet and Testnet) support for burn addresses
- Added transaction history pages for deposits, mints, and redemptions
- Enhanced login form with proper loading state management

### UI/UX Improvements
- Simplified redeem success page with cleaner, more focused design
- Improved visual feedback with pulse indicators and better typography
- Enhanced error messaging to be more specific and actionable
- Updated domain references across all components

### Code Quality
- Removed 25,000+ lines of deprecated code
- Improved data validation and error handling
- Better separation of concerns in component architecture
- Enhanced type safety and null handling

---

*This changelog documents the 5 most recent commits as of December 30, 2025.*

