# Admin Frontend API Endpoints Documentation

This document contains all API endpoints used by the admin frontend, including request payloads, query parameters, and response structures.

**Base URL**: `process.env.NEXT_PUBLIC_API_URL` (default: `http://localhost:8000/api`)

**Authentication**: All endpoints require authentication via HTTP-only cookies (set by backend on login).

---

## Table of Contents

1. [Authentication](#authentication)
2. [Staff Management](#staff-management)
3. [Client Management](#client-management)
4. [Payment Accounts](#payment-accounts)
5. [Blockchain Wallets](#blockchain-wallets)
6. [Burn Addresses](#burn-addresses)
7. [Pending Deposits](#pending-deposits)
8. [Pending Redemptions](#pending-redemptions)
9. [Initiated Redemptions](#initiated-redemptions)
10. [Failed Redemptions](#failed-redemptions)
11. [Redeem Fees](#redeem-fees)
12. [Tier Limits](#tier-limits)
13. [KYC/AML](#kycaml)
14. [Access Control](#access-control)
15. [Audit Logs](#audit-logs)
16. [Dashboard](#dashboard)
17. [Email Templates](#email-templates)
18. [Settings](#settings)

---

## Authentication

### POST `/auth/create`
Create a new staff member.

**Request Body:**
```typescript
{
  token: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleId: string;
  middleName?: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  employeeId?: string;
  bio?: string;
}
```

**Response:** `Staff`

---

### POST `/auth/initiate`
Initiate staff signup process.

**Request Body:**
```typescript
{
  email: string;
  roleId: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### POST `/auth/verify-token`
Verify signup token.

**Request Body:**
```typescript
{
  token: string;
}
```

**Response:**
```typescript
{
  message?: string;
  email: string;
  roleName: string;
  roleId: string;
  token: string;
}
```

---

### POST `/auth/login`
Login with email and password.

**Request Body:**
```typescript
{
  email: string;
  password: string;
}
```

**Response (Success):**
```typescript
{
  staff: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}
```

**Response (MFA Required):**
```typescript
{
  status: string;
  tempToken: string;
  email: string;
}
```

---

### GET `/auth/me`
Get current authenticated staff member.

**Response:**
```typescript
{
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  role: string;
  roleType: string;
  department?: string;
  profileImage: string | null;
  permissions: string[];
}
```

---

### GET `/auth/validate`
Validate session with minimal payload.

**Response:**
```typescript
{
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  roleType: string;
}
```

---

### POST `/auth/logout`
Logout (clears cookies on server).

**Response:** `void`

---

### GET `/auth/mfa/status`
Get MFA status for current user.

**Response:**
```typescript
{
  enabled: boolean;
}
```

---

### POST `/auth/mfa/setup`
Initiate MFA setup.

**Response:**
```typescript
{
  secret: string;
  qrCode: string;
  backupCodes: string[];
}
```

---

### POST `/auth/mfa/confirm`
Confirm and enable MFA.

**Request Body:**
```typescript
{
  token: string;
}
```

**Response:** `boolean`

---

### POST `/auth/mfa/disable`
Disable MFA.

**Request Body:**
```typescript
{
  token: string;
}
```

**Response:** `boolean`

---

### POST `/auth/verify-mfa`
Verify MFA code during login.

**Request Body:**
```typescript
{
  tempToken: string;
  mfaCode: string;
}
```

**Response:**
```typescript
{
  fullToken: string;
}
```

---

## Staff Management

### GET `/staff`
Get all staff members.

**Response:** `Staff[]`

---

### GET `/staff/:id`
Get single staff member with full details.

**Response:** `Staff`

---

### PATCH `/staff/update-self`
Update staff details by the logged-in staff member.

**Request Body:**
```typescript
{
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  employeeId?: string;
  hireDate?: string;
  salary?: string;
  contractType?: string;
  workLocation?: string;
  bio?: string;
  twoFactorEnabled?: boolean;
  complianceScore?: number;
  performanceRating?: string;
}
```

**Response:** `Staff`

---

### PATCH `/staff/:staffId`
Update staff details by admin for any staff member.

**Request Body:** Same as `/staff/update-self`

**Response:** `Staff`

---

### PATCH `/staff/:staffId/deactivate`
Deactivate staff member (admin action).

**Response:** `void`

---

### PATCH `/staff/:staffId/activate`
Activate staff member (admin action).

**Response:** `void`

---

### GET `/staff/:staffId/documents`
Get staff documents.

**Response:** `StaffDocument[]`

---

### PATCH `/staff/profile-image`
Update staff profile image.

**Request Body:** `FormData` with field `profileImage` (File)

**Headers:**
```
Content-Type: undefined (let browser set it)
Accept: application/json
```

**Response:** `Staff`

---

### PATCH `/staff/password`
Change password for current staff member.

**Request Body:**
```typescript
{
  currentPassword: string;
  newPassword: string;
}
```

**Response:** `void`

---

### PATCH `/staff/:staffId/password-reset`
Reset password for a staff member (admin action).

**Request Body:**
```typescript
{
  newPassword: string;
}
```

**Response:** `void`

---

## Client Management

### GET `/clients`
Get all clients.

**Response:** `Client[]`

---

### GET `/clients/:id`
Get client by ID.

**Response:** `Client`

---

### GET `/clients/:clientId`
Get client details (full profile).

**Response:** `ClientDetails`

**ClientDetails Structure:**
```typescript
{
  id: string;
  firstName: string;
  lastName: string;
  middleName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  clientType: string;
  accountType: string;
  verificationStatus: string;
  kycStatus: string;
  kycLevel: string;
  kycVerifiedAt: string | null;
  kycExpiresAt: string | null;
  country: string;
  city: string;
  address: string;
  businessProfile: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
    kycStatus: string;
  } | null;
  tokenDetails: {
    balance: string;
    balanceRaw: number;
    lifetimeMinted: number;
    lifetimeBurned: number;
    lastTransaction: string | null;
    transactionCount: number;
  };
  fiatDetails: {
    balance: string;
    balanceRaw: number;
    pendingBalance: number;
    lifetimeDeposits: number;
    lifetimeConverted: number;
    lastTransaction: string | null;
    transactionCount: number;
  };
  transactionLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    singleMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
    dailyWithdrawalLimit: string;
    monthlyWithdrawalLimit: string;
  } | null;
  complianceInfo: {
    amlRiskScore: number;
    riskLevel: string;
    riskRating: string;
    lastComplianceCheck: string;
    nextRiskReview: string | null;
    flaggedTransactions: number;
    isPoliticallyExposed: boolean;
    isPepRelative: boolean;
    sanctionsCheckStatus: string;
    lastSanctionsCheck: string | null;
    watchlistMatch: boolean;
  };
  securityInfo: {
    emailVerified: boolean;
    phoneVerified: boolean;
    twoFactorEnabled: boolean;
    mfaEnforcedAt: string | null;
    lastMfaVerifiedAt: string | null;
    passwordChangedAt: string | null;
    lastPasswordResetRequest: string | null;
    failedLoginCount: number;
    accountLocked: boolean;
    accountLockedAt: string | null;
    accountLockedUntil: string | null;
    lastFailedLoginAt: string | null;
  };
  activityStats: {
    totalDeposits: number;
    totalMints: number;
    totalRedemptions: number;
    totalLogins: number;
    lifetimeValue: number;
    engagementScore: number;
    profileCompleteness: number;
  };
  preferences: {
    preferredLanguage: string;
    preferredCurrency: string;
    timezone: string;
    emailNotifications: boolean;
    smsNotifications: boolean;
    pushNotifications: boolean;
    consentToMarketing: boolean;
  };
  accountStatus: string;
  blacklisted: boolean;
  blacklistedReason: string | null;
  blacklistedAt: string | null;
  referralInfo: {
    referralCode: string | null;
    referredBy: string | null;
    totalReferrals: number;
    referralRewardedAt: string | null;
  };
  createdAt: string;
  updatedAt: string;
  lastLogin: string | null;
  lastIpAddress: string | null;
  lastUserAgent: string | null;
  lastLoginPlatform: string | null;
  createdBy: string;
  updatedBy: string | null;
  deactivatedAt: string | null;
  deactivatedBy: string | null;
  deactivationReason: string | null;
}
```

---

### PATCH `/clients/:clientId/activate`
Activate client.

**Response:**
```typescript
{
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  kycStatus: string;
  activatedAt: string;
  activatedBy: string;
  message: string;
}
```

---

### PATCH `/clients/:clientId/deactivate`
Deactivate client.

**Response:** `void`

---

### POST `/staff/limits/users/:userId/custom`
Set custom limits for a user.

**Request Body:**
```typescript
{
  limits: {
    dailyMint: number;
    monthlyMint: number;
    dailyTransaction: number;
    monthlyTransaction: number;
  };
  reason: string;
  expiresAt: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  userId: string;
  limits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
  };
  customLimitsExpire: string;
  setBy: string;
  reason: string;
}
```

---

### POST `/staff/limits/users/:userId/temporary-increase`
Temporarily increase limits for a user.

**Request Body:**
```typescript
{
  multiplier: number;
  durationDays: number;
  reason: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  userId: string;
  originalLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  newLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  expiresAt: string;
  multiplier: number;
  reason: string;
  approvedBy: string;
}
```

---

### POST `/staff/limits/users/:userId/reduce-for-risk`
Reduce limits for risk management.

**Request Body:**
```typescript
{
  reductionPercentage: number;
  reason: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  userId: string;
  originalLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  newLimits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
  };
  reductionPercentage: number;
  reason: string;
  reducedBy: string;
  reducedAt: string;
}
```

---

### POST `/staff/limits/users/:userId/reset`
Reset limits to tier defaults.

**Response:**
```typescript
{
  success: boolean;
  message: string;
  userId: string;
  kycTier: string;
  limits: {
    dailyMintLimit: string;
    monthlyMintLimit: string;
    singleMintLimit: string;
    dailyTransactionLimit: string;
    monthlyTransactionLimit: string;
    dailyWithdrawalLimit: string;
    monthlyWithdrawalLimit: string;
  };
  customLimitsRemoved: boolean;
  resetBy: string;
  resetAt: string;
}
```

---

## Payment Accounts

### GET `/payment-accounts`
Get all payment accounts.

**Query Parameters:**
- `paymentMethod` (optional): `"BANK_TRANSFER" | "MOBILE_MONEY"`
- `includeInactive` (optional): `"true" | "false"`

**Response:** `PaymentAccount[]`

**PaymentAccount Structure:**
```typescript
{
  id: string;
  type: "BANK_TRANSFER" | "MOBILE_MONEY";
  provider: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  instructions?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

---

### GET `/payment-accounts/:id`
Get single payment account.

**Response:** `PaymentAccount`

---

### POST `/payment-accounts`
Create payment account.

**Request Body:**
```typescript
{
  type: "BANK_TRANSFER" | "MOBILE_MONEY";
  provider: string;
  accountName: string;
  accountNumber: string;
  currency?: string;
  instructions?: string;
}
```

**Response:** `PaymentAccount`

---

### PATCH `/payment-accounts/:id`
Update payment account.

**Request Body:**
```typescript
{
  provider?: string;
  accountName?: string;
  accountNumber?: string;
  isActive?: boolean;
  instructions?: string;
}
```

**Response:** `PaymentAccount`

---

### DELETE `/payment-accounts/:id`
Delete payment account.

**Response:** `void`

---

### GET `/payment-accounts/banks`
Get supported banks.

**Response:**
```typescript
Array<{
  name: string;
  value: string;
}>
```

---

### POST `/payment-accounts/banks`
Add supported banks.

**Request Body:** `string[]` (array of bank names)

**Response:**
```typescript
{
  message: string;
}
```

---

## Blockchain Wallets

### GET `/staff/blockchain-config/wallets/status`
Get wallet status for all chains.

**Response:** `ChainWalletStatus[]`

**ChainWalletStatus Structure:**
```typescript
{
  chainId: string;
  chainName: string;
  isTestnet: boolean;
  contractAddress: string | null;
  masterMinter: string | null;
  burnWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
    canMint: boolean;
    canBurn: boolean;
  } | null;
}
```

---

### GET `/staff/blockchain-config/wallets/status/:chainId`
Get wallet status for a specific chain.

**Response:** `ChainWalletStatus`

---

### POST `/staff/blockchain-config/wallets/setup`
Setup mint and burn wallets for a chain.

**Request Body:**
```typescript
{
  chainId: string;
  burnWalletAddress: string;
  privateKey?: string; // Optional - for validation only
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  chainId: string;
  burnWallet: {
    id: string;
    address: string;
    isMinter: boolean;
    allowance: string;
    isActive: boolean;
  };
}
```

---

### POST `/staff/blockchain-config/wallets/verify`
Verify wallet configuration for a chain.

**Request Body:**
```typescript
{
  chainId: string;
  burnWalletAddress: string;
}
```

**Response:**
```typescript
{
  chainId: string;
  contractAddress: string;
  masterMinter: string;
  burnWallet: {
    address: string;
    isMinter: boolean;
    allowance: string;
    canMint: boolean;
    canBurn: boolean;
  };
}
```

---

### GET `/staff/blockchain-config/active-chains`
Get active chains.

**Response:** `ActiveChain[]`

**ActiveChain Structure:**
```typescript
{
  chainId: string;
  chainName: string;
  isTestnet: boolean;
}
```

---

## Burn Addresses

### GET `/staff/blockchain-config/burn-wallets`
Get all burn addresses (public addresses for users).

**Response:** `BurnAddressesResponse` or `BurnAddress[]`

**BurnAddressesResponse Structure:**
```typescript
{
  burnAddresses: Array<{
    walletId: string;
    chainId: string;
    chainName: string;
    address: string;
    isActive?: boolean;
    qrCode?: string;
  }>;
  instructions: string;
}
```

---

### POST `/staff/blockchain-config/burn-wallets/add`
Add a new burn wallet (staff only).

**Request Body:**
```typescript
{
  chainId: string;
  address: string;
  privateKey?: string; // Optional - only for validation. Actual key must be in env vars
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  wallet: {
    id: string;
    chainId: string;
    address: string;
    isActive: boolean;
    createdAt: string;
  };
}
```

---

### POST `/staff/blockchain-config/burn-wallets/:walletId/toggle-status`
Deactivate/activate a burn wallet.

**Response:**
```typescript
{
  success: boolean;
  message: string;
  walletId: string;
  isActive: boolean;
}
```

---

### GET `/staff/blockchain-config/burn-wallets/:walletId/balance`
Get burn wallet balance.

**Response:**
```typescript
{
  walletId: string;
  chainId: string;
  address: string;
  balance: string;
  currency: string;
  nativeBalance: string;
  nativeCurrency: string;
  totalReceived: string;
  totalBurned: string;
  lastSyncedAt: string;
}
```

---

## Pending Deposits

### GET `/fiat-transactions/deposits/pending`
Get all pending deposits.

**Response:**
```typescript
{
  deposits: Array<{
    id: string;
    user: {
      id: string;
      email: string;
      name: string;
      phone: string;
    };
    amount: number;
    currency: string;
    paymentMethod: string;
    paymentReference: string;
    fiatAccount: {
      accountName: string;
      accountNumber: string;
      provider: string;
      type: string;
    };
    status: string;
    createdAt: string;
    metadata: Record<string, any>;
  }>;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}
```

---

### GET `/fiat-transactions/deposits/pending/:id`
Get single pending deposit.

**Response:** `PendingDeposit`

---

### POST `/fiat-transactions/deposit/:id/confirm`
Approve (confirm) a pending deposit.

**Request Body:**
```typescript
{
  actualAmount?: number;
  notes?: string;
}
```

**Response:** `PendingDeposit`

---

### POST `/fiat-transactions/deposit/:id/reject`
Reject a pending deposit.

**Request Body:**
```typescript
{
  reason: string;
}
```

**Response:** `PendingDeposit`

---

## Pending Redemptions

### GET `/staff/redemptions/pending`
Get all pending redemptions (PENDING status).

**Query Parameters:**
- `limit` (optional): `number`
- `offset` (optional): `number`

**Response:**
```typescript
{
  redemptions: PendingRedemption[];
  total: number;
  limit: number;
  offset: number;
}
```

**PendingRedemption Structure:**
```typescript
{
  id: string;
  userId: string;
  walletId: string;
  fiatAccountId: string;
  cryptoAmount: string;
  fiatAmount: string;
  fiatCurrency: string;
  exchangeRate: string;
  processingFee: string;
  totalFee: string;
  redeemMethod: "BANK_TRANSFER" | "MOBILE_MONEY";
  chainId: string;
  userTxHash: string;
  userTxBlockNumber: number;
  status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" | "AWAITING_SGHS";
  receivedAt: string;
  description: string;
  createdAt: string;
  user: {
    email: string;
    firstName: string;
    lastName: string;
  };
  wallet?: {
    address: string;
  };
  fromWallet?: {
    address: string;
  };
  fiatAccount: {
    type: "BANK" | "MOBILE_MONEY";
    provider: string;
    accountNumber: string;
    accountName: string;
  };
}
```

---

### GET `/staff/redemptions/initiated`
Get all initiated redemptions (AWAITING_SGHS status).

**Query Parameters:**
- `limit` (optional): `number`
- `offset` (optional): `number`

**Response:**
```typescript
{
  redemptions: PendingRedemption[];
  total: number;
  limit: number;
  offset: number;
}
```

---

### GET `/staff/redemptions/pending/:id`
Get single pending redemption.

**Response:** `PendingRedemption`

---

### POST `/staff/redemptions/:id/confirm`
Confirm (approve) a pending redemption - burns sGHS.

**Request Body:**
```typescript
{
  confirmed: boolean;
  notes?: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  redeemId: string;
  burnTxHash: string;
  blockExplorer: string;
  nextStep: string;
  payoutDetails: {
    amount: number;
    currency: string;
    account: {
      provider: string;
      accountNumber: string;
      accountName: string;
    };
  };
}
```

---

### POST `/staff/redemptions/:id/reject`
Reject a pending redemption.

**Request Body:**
```typescript
{
  reason: string;
}
```

**Response:** `void`

---

### POST `/staff/redemptions/:id/check-tx`
Manually check if transaction was detected on-chain.

**Request Body:**
```typescript
{
  txHash?: string;
}
```

**Response:**
```typescript
{
  found: boolean;
  matches?: boolean;
  txHash?: string;
  blockNumber?: number;
  details?: {
    from: string;
    to: string;
    amount: number;
    expectedAmount: number;
    amountDiff: number;
  };
  error?: string;
}
```

---

### POST `/staff/redemptions/:id/force-check`
Force immediate check for a redemption.

**Response:**
```typescript
{
  success: boolean;
  found: boolean;
  message?: string;
  txHash?: string;
  blockNumber?: number;
  error?: string;
}
```

---

## Initiated Redemptions

### GET `/staff/redemptions/initiated`
Get all initiated redemptions (AWAITING_SGHS status).

**Query Parameters:**
- `limit` (optional): `number`
- `offset` (optional): `number`

**Response:**
```typescript
{
  redemptions: PendingRedemption[];
  total: number;
  limit: number;
  offset: number;
}
```

---

## Failed Redemptions

### GET `/staff/redemptions/failed`
Get all failed redemptions (FAILED status).

**Query Parameters:**
- `limit` (optional): `number`
- `offset` (optional): `number`

**Response:**
```typescript
{
  redemptions: FailedRedemption[];
  total: number;
  limit: number;
  offset: number;
}
```

**FailedRedemption Structure:**
```typescript
PendingRedemption & {
  failureReason?: string;
  failedAt?: string;
  metadata?: {
    tokensRefunded?: boolean;
    burnError?: string;
    refundTransactionError?: string;
  };
}
```

---

### GET `/staff/redemptions/:id`
Get single failed redemption.

**Response:** `FailedRedemption`

---

### POST `/staff/redemptions/:id/refund`
Refund tokens for a failed redemption.

**Response:**
```typescript
{
  success: boolean;
  message: string;
  redeemId: string;
  amount: number;
  chainId: string;
}
```

---

### POST `/staff/redemptions/:id/confirm`
Confirm/retry a failed redemption (burns sGHS).

**Request Body:**
```typescript
{
  confirmed: boolean;
  notes?: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  redeemId: string;
  burnTxHash?: string;
  blockNumber?: number;
}
```

---

## Redeem Fees

### POST `/staff/redemptions/fees/create`
Create a new redeem fee.

**Request Body:**
```typescript
{
  processingFeeRate: number;
  minimumFee: number;
  maximumFee: number;
  notes?: string;
}
```

**Response:** `RedeemFee`

**RedeemFee Structure:**
```typescript
{
  id: string;
  version: string;
  processingFeeRate: string;
  minimumFee: string;
  maximumFee: string;
  isActive: boolean;
  effectiveFrom: string;
  effectiveUntil: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  notes: string | null;
}
```

---

### GET `/staff/redemptions/fees`
Get all redeem fees.

**Response:** `RedeemFee[]`

---

### GET `/staff/redemptions/fees/active`
Get active redeem fee.

**Response:** `RedeemFee` or `null`

---

### GET `/staff/redemptions/fees/:id`
Get fee by ID.

**Response:** `RedeemFee`

---

## Tier Limits

### GET `/limits/tiers/:tier`
Get tier details.

**Path Parameters:**
- `tier`: `"TIER_1" | "TIER_2" | "TIER_3"`

**Response:** `TierLimits`

**TierLimits Structure:**
```typescript
{
  id: string;
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  minimumDeposit: number;
  singleMint: number;
  dailyMint: number;
  monthlyMint: number;
  singleRedemption: number;
  dailyRedemption: number;
  monthlyRedemption: number;
}
```

---

### PUT `/limits/tiers/:tier`
Update tier limits.

**Path Parameters:**
- `tier`: `"TIER_1" | "TIER_2" | "TIER_3"`

**Request Body:**
```typescript
{
  minimumDeposit?: number;
  singleMint?: number;
  dailyMint?: number;
  monthlyMint?: number;
  singleRedemption?: number;
  dailyRedemption?: number;
  monthlyRedemption?: number;
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  tier: "TIER_1" | "TIER_2" | "TIER_3";
  updatedLimits: TierLimits;
  effectiveFrom: string;
}
```

---

## KYC/AML

### GET `/staff/kyc/stats`
Get KYC/AML Overview data.

**Response:**
```typescript
{
  standard: any;
  business: any;
  combined: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}
```

---

### GET `/staff/kyc/standard/pending`
Get all pending standard (individual) verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: PendingVerification[];
}
```

---

### GET `/staff/kyc/business/pending`
Get all pending business verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: PendingVerification[];
}
```

---

### GET `/staff/kyc/standard/approved`
Get all approved standard verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: ApprovedVerification[];
}
```

---

### GET `/staff/kyc/business/approved`
Get all approved business verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: ApprovedVerification[];
}
```

---

### GET `/staff/kyc/standard/rejected`
Get all rejected standard verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: FailedVerification[];
}
```

---

### GET `/staff/kyc/business/rejected`
Get all rejected business verifications.

**Query Parameters:**
- `page` (optional): `number` (default: 1)
- `limit` (optional): `number` (default: 100)

**Response:**
```typescript
{
  data: FailedVerification[];
}
```

---

### GET `/staff/kyc/standard/:id`
Get KYC details by KYC record ID (standard/individual).

**Response:** `KycDetails`

---

### GET `/staff/kyc/business/:id`
Get KYC details by KYC record ID (business).

**Response:** `KycDetails`

**KycDetails Structure:**
```typescript
{
  id: string;
  userId: string;
  type: "INDIVIDUAL" | "BUSINESS";
  overallStatus: "PENDING" | "IN_PROGRESS" | "VERIFIED" | "REJECTED";
  overallProgress: number;
  personalInfo?: {
    firstName: string;
    lastName: string;
    middleName?: string;
    dateOfBirth: string;
    nationality: string;
  };
  documentInfo?: {
    idType: string;
    idNumber: string;
    idExpiryDate?: string;
    documentFrontUrl: string;
    documentBackUrl?: string;
    selfieUrl?: string;
    proofOfAddressUrl?: string;
  };
  addressInfo?: {
    address: string;
    city: string;
    country: string;
  };
  businessInformation?: {
    legalEntityName: string;
    businessRegistrationNumber: string;
    businessType: string;
    taxIdentificationNumber?: string;
    registeredAddress: string;
    operationalAddress?: string;
    contactEmail: string;
    contactPhoneNumber: string;
    sourceOfFunds?: string;
  };
  representative?: {
    name: string;
    position: string;
    idType: string;
    idNumber: string;
  };
  personnel?: {
    directors?: Array<{
      fullName: string;
      position: string;
      idType: string;
      idNumber: string;
      nationality?: string;
    }>;
    shareholders?: Array<{
      fullName: string;
      shareholderType: string;
      ownershipPercentage: number;
    }>;
    authorizedSignatories?: Array<{
      fullName: string;
      position: string;
      idType: string;
      idNumber: string;
    }>;
    beneficialOwners?: Array<any>;
  };
  verificationSteps?: any;
  verificationStatus?: {
    overall?: {
      status: string;
      progress: number;
      rejectionReason?: string | null;
    };
    steps?: any;
  };
  documents?: any;
  timestamps?: {
    submittedAt: string;
    reviewedAt?: string | null;
    reviewedBy?: string | null;
  };
  rejection?: {
    reason: string;
  } | null;
  user?: {
    id: string;
    email: string;
    kycStatus: string;
    kycVerifiedAt?: string;
    kycExpiresAt?: string;
  };
  businessProfile?: {
    id: string;
    businessName: string;
    registrationNumber: string;
    tinNumber?: string;
    businessType: string;
    kycStatus: string;
    kycVerifiedAt?: string;
  };
}
```

---

### POST `/staff/kyc/standard/:verificationId/approve`
Approve standard KYC.

**Request Body:**
```typescript
{
  tier?: string; // KYC tier to assign (TIER_1, TIER_2, etc.)
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### POST `/staff/kyc/standard/:verificationId/reject`
Reject standard KYC.

**Request Body:**
```typescript
{
  reason: string;
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### POST `/staff/kyc/business/:verificationId/approve`
Approve business KYC.

**Request Body:**
```typescript
{
  tier?: string; // KYC tier to assign (TIER_1, TIER_2, etc.)
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### POST `/staff/kyc/business/:verificationId/reject`
Reject business KYC.

**Request Body:**
```typescript
{
  reason: string;
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### PATCH `/staff/kyc/standard/:verificationId/step`
Review standard step.

**Request Body:**
```typescript
{
  step: string;
  status: "COMPLETED" | "FAILED" | "IN_PROGRESS";
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

### PATCH `/staff/kyc/business/:verificationId/step`
Review business step.

**Request Body:**
```typescript
{
  step: string;
  status: "COMPLETED" | "FAILED" | "IN_PROGRESS";
  notes?: string;
}
```

**Response:**
```typescript
{
  message: string;
}
```

---

## Access Control

### GET `/access/permissions`
Get all permissions.

**Response:** `PermissionResponseDto[]`

**PermissionResponseDto Structure:**
```typescript
{
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  description?: string;
  category?: string;
  riskLevel: "Low" | "Medium" | "High";
  status: "Active" | "Inactive" | "Deprecated" | "Pending";
  createdAt: string;
  updatedAt: string;
  roles?: RoleMinimalDto[];
  assignedRoleCount?: number;
  usageCount?: number;
  lastUsed?: string;
}
```

---

### GET `/access/permissions/:id`
Get permission by ID.

**Response:** `PermissionResponseDto`

---

### PATCH `/access/permissions/:id/deactivate`
Deactivate permission.

**Response:** `void`

---

### PATCH `/access/permissions/:id/activate`
Activate permission.

**Response:** `PermissionResponseDto`

---

### GET `/access/roles`
Get all roles.

**Response:** `RoleResponseDto[]`

**RoleResponseDto Structure:**
```typescript
{
  id: string;
  name: string;
  description?: string;
  type: "System" | "Custom";
  status: "Active" | "Pending" | "Inactive";
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  creator?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  updatedBy?: string;
  updater?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  permissions: Array<{
    id: string;
    name: string;
    value: string;
    resource: string;
    action: string;
    description?: string;
    assignedAt?: string;
  }>;
  staff: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    status: string;
    assignedAt?: string;
    assignedBy?: string;
  }>;
  count?: {
    staff: number;
    permissions: number;
  };
}
```

---

### GET `/access/roles/:id`
Get role by ID.

**Response:** `RoleResponseDto`

---

### POST `/access/roles`
Create role.

**Request Body:**
```typescript
{
  name: string;
  description?: string;
  permissionIds?: string[];
  createdBy?: string;
}
```

**Response:** `RoleResponseDto`

---

### PATCH `/access/roles/:id`
Update role.

**Request Body:**
```typescript
{
  name?: string;
  description?: string;
  status?: "Active" | "Pending" | "Inactive";
  updatedBy?: string;
  updatedAt?: string;
}
```

**Response:** `RoleResponseDto`

---

### DELETE `/access/roles/:id`
Delete role.

**Response:** `void`

---

### PATCH `/access/roles/:roleId/permissions`
Update role permissions.

**Request Body:**
```typescript
{
  permissionIds: string[];
  updatedBy?: string;
  updatedAt?: string;
}
```

**Response:** `RoleResponseDto`

---

### PATCH `/access/staff/:staffId/role`
Assign role to staff.

**Request Body:**
```typescript
{
  roleId: string;
}
```

**Response:** `void`

---

### GET `/access/roles/:roleId/staff`
Get staff by role.

**Response:**
```typescript
{
  role: {
    id: string;
    name: string;
    description?: string;
    type: string;
  };
  staffCount: number;
  staff: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    status: string;
    assignedAt?: string;
    assignedBy?: string;
    assignerName?: string;
  }>;
}
```

---

### POST `/access/roles/bulk-assign`
Bulk assign role to multiple staff.

**Request Body:**
```typescript
{
  roleId: string;
  staffIds: string[];
}
```

**Response:**
```typescript
{
  role: {
    id: string;
    name: string;
  };
  results: {
    total: number;
    successful: number;
    failed: number;
    successfulIds: string[];
    failures: Array<{
      staffId: string;
      reason: string;
    }>;
  };
  message: string;
}
```

---

### GET `/access/user-assignments`
Get all user assignments.

**Response:** `UserAssignment[]`

---

## Audit Logs

### GET `/audit-logs/staff/:staffId`
Get staff member audit logs.

**Response:** `AuditLogPayload[]`

**AuditLogPayload Structure:**
```typescript
{
  id: string;
  staffId: string;
  action: string;
  description: string;
  resource: string | null;
  resourceId: string | null;
  ipAddress: string;
  userAgent: string | null;
  status: "success" | "failed";
  metadata: {
    loginMethod: "password";
    twoFactorEnabled: boolean;
    firstLogin: boolean;
  };
  timestamp: string;
  userName: string;
  userEmail: string;
  department: string;
  severity: "low" | "medium" | "high";
  location: string;
  sessionId: string;
}
```

---

### GET `/audit-logs`
Get all audit logs.

**Response:** `AuditLogPayload[]`

---

### GET `/audit-logs/:logId`
Get detailed audit log by ID.

**Response:** `AuditLogDetailContext`

**AuditLogDetailContext Structure:**
```typescript
{
  auditLog: {
    id: string;
    timestamp: string;
    userId: string;
    userName: string;
    userEmail: string;
    action: string;
    description: string;
    resource: string;
    resourceId: string;
    ipAddress: string;
    userAgent: string;
    status: "success" | "failed";
    severity: "low" | "medium" | "high";
    department: string;
    location: string;
    sessionId: string;
    metadata: {
      loginMethod?: string;
      twoFactorEnabled?: boolean;
      deviceType?: string;
      browser?: string;
      os?: string;
      screenResolution?: string;
      timezone?: string;
      language?: string;
    };
  };
  relatedLogs: Array<{
    id: string;
    timestamp: string;
    action: string;
    description: string;
    status: "success" | "failed";
    severity: "low" | "medium" | "high";
  }>;
  userActivity: {
    totalLogins: number;
    lastLogin: string;
    averageSessionDuration: string;
    failedLoginAttempts: number;
    accountLockouts: number;
    permissionsChanged: number;
    recentActions: Array<{
      action: string;
      timestamp: string;
      description: string;
    }>;
  };
  securityAnalysis: {
    riskScore: number;
    riskLevel: "low" | "medium" | "high";
    threatIndicators: string[];
    anomalies: string[];
    recommendations: string[];
  };
  systemContext: {
    serverVersion: string;
    environment: string;
    region: string;
    deploymentId: string;
    buildNumber: string;
  };
}
```

---

### GET `/audit-logs/staff/:staffId/activity-logs`
Get activity logs for a staff member.

**Response:** `ActivityLogPayload[]`

**ActivityLogPayload Structure:**
```typescript
{
  id: string;
  staffId: string;
  type: string;
  description: string;
  timestamp: Date;
  icon: string | null;
}
```

---

## Dashboard

### GET `/dashboard`
Get dashboard data.

**Response:** `DashboardData`

**DashboardData Structure:**
```typescript
{
  metrics: {
    totalReserveValue: number;
    reserveChange: number;
    activeUsers: number;
    userChange: number;
    dailyTransactions: number;
    transactionChange: number;
    complianceScore: number;
    complianceChange: number;
  };
  transactionData: Array<{
    month: string;
    volume: number;
    target: number;
  }>;
  reserveBreakdown: Array<{
    name: string;
    value: number;
    amount: number;
    color: string;
  }>;
  recentTransactions: Array<{
    id: string;
    user: {
      name: string;
      email: string;
      avatar?: string;
    };
    amount: string;
    type: string;
    status: string;
    date: string;
  }>;
  complianceItems: Array<{
    id: number;
    name: string;
    status: string;
    score: number;
    growth: string;
    riskLevel: string;
    category: string;
  }>;
  userGrowth: Array<{
    month: string;
    new: number;
    active: number;
    inactive: number;
  }>;
  userDemographics: Array<{
    ageGroup: string;
    users: number;
    percentage: string;
    growth: string;
    growthColor: string;
  }>;
  regionsData: Array<{
    region: string;
    users: number;
    volume: string;
    growth: string;
    growthColor: string;
  }>;
  lastUpdated: string;
}
```

---

## Email Templates

### GET `/mail/templates`
Get all email templates.

**Response:** `EmailTemplateResponse[]`

**EmailTemplateResponse Structure:**
```typescript
{
  id: string;
  title: string;
  subject: string;
  content: string;
  description: string | null;
  templateType: string | null;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
```

---

### GET `/mail/templates/:id`
Get email template by ID.

**Response:** `EmailTemplateResponse`

---

### POST `/mail/templates`
Create email template.

**Request Body:**
```typescript
{
  title: string;
  subject: string;
  content: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}
```

**Response:** `EmailTemplateResponse`

---

### PATCH `/mail/templates/:id`
Update email template.

**Request Body:**
```typescript
{
  title?: string;
  subject?: string;
  content?: string;
  description?: string;
  isEnabled?: boolean;
  templateType?: string;
}
```

**Response:** `EmailTemplateResponse`

---

### DELETE `/mail/templates/:id`
Delete email template.

**Response:** `void`

---

## Settings

### GET `/settings/email`
Get email settings.

**Response:** `EmailSettings`

**EmailSettings Structure:**
```typescript
{
  providers: Array<{
    id?: string;
    provider: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
    apiKey: string;
    fromEmail: string;
    fromName: string;
    enabled: boolean;
  }>;
  defaultProvider: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
  securityEmail: string;
  providerAssignment: {
    notifications: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
    marketing: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
    securityAlerts: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
    systemUpdates: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
    transactional: "resend" | "sendgrid" | "ses" | "mailgun" | "postmark";
  };
  branding: {
    frontendUrl: string;
    emailSignature: string;
    companyName: string;
    companyLogo: string | null;
    primaryColor: string;
    secondaryColor: string;
  };
  preferences: {
    enableNotifications: boolean;
    enableMarketing: boolean;
    enableSecurityAlerts: boolean;
    enableSystemUpdates: boolean;
  };
  templates: {
    email_verification?: {
      type: "email_verification";
      subject: string;
      html: string;
      text?: string;
      enabled: boolean;
    };
    kyc_approved?: {
      type: "kyc_approved";
      subject: string;
      html: string;
      text?: string;
      enabled: boolean;
    };
    // ... other template types
  };
}
```

---

### PUT `/settings/email`
Update email settings.

**Request Body:**
```typescript
{
  providers?: EmailProviderConfig[];
  defaultProvider?: EmailProvider;
  securityEmail?: string;
  providerAssignment?: Partial<EmailSettings["providerAssignment"]>;
  branding?: Partial<EmailSettings["branding"]>;
  templates?: Partial<EmailSettings["templates"]>;
  preferences?: Partial<EmailSettings["preferences"]>;
}
```

**Response:** `EmailSettings`

---

### GET `/auth-policy`
Get all security policies.

**Response:** `SecurityPolicy[]`

**SecurityPolicy Structure:**
```typescript
{
  id: string;
  type: "SUPER_ADMIN" | "NORMAL_STAFF";
  mfaRequired: boolean;
  requireHardwareKey: boolean;
  ipWhitelistEnabled: boolean;
  allowedIPs: string[];
  geoRestrictionEnabled: boolean;
  allowedCountries: string[];
  blockVPNs: boolean;
  maxSessionDuration: number; // milliseconds
  idleTimeout: number; // milliseconds
  maxConcurrentSessions: number;
  requireReauthForCritical: boolean;
  reauthValidityWindow: number; // milliseconds
  trustedProxies: string[];
  vpnCheckEnabled: boolean;
  maxFailedLoginAttempts: number;
  accountLockDurationMinutes: number; // max 1440
  autoUnlockAfterLockout: boolean;
  notifyOnAccountLockout: boolean;
  minPasswordLength: number; // 6-32
  passwordExpiryDays: number; // 0 = no expiry
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecialChar: boolean;
  businessHoursOnly?: boolean; // Normal Staff only
  allowedHoursStart?: number | null; // 0-23
  allowedHoursEnd?: number | null; // 0-23
  allowedDays?: number[]; // 1-7 (Monday-Sunday)
  timezone?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creator?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}
```

---

### GET `/auth-policy/:type`
Get security policy by type.

**Path Parameters:**
- `type`: `"super_admin" | "normal_staff"`

**Response:** `SecurityPolicy`

---

### PATCH `/auth-policy/:type`
Update security policy by type.

**Path Parameters:**
- `type`: `"super_admin" | "normal_staff"`

**Request Body:**
```typescript
{
  mfaRequired?: boolean;
  requireHardwareKey?: boolean;
  ipWhitelistEnabled?: boolean;
  allowedIPs?: string[];
  geoRestrictionEnabled?: boolean;
  allowedCountries?: string[];
  blockVPNs?: boolean;
  maxSessionDuration?: number;
  idleTimeout?: number;
  maxConcurrentSessions?: number;
  requireReauthForCritical?: boolean;
  reauthValidityWindow?: number;
  trustedProxies?: string[];
  vpnCheckEnabled?: boolean;
  maxFailedLoginAttempts?: number;
  accountLockDurationMinutes?: number;
  autoUnlockAfterLockout?: boolean;
  notifyOnAccountLockout?: boolean;
  minPasswordLength?: number;
  passwordExpiryDays?: number;
  requireUppercase?: boolean;
  requireLowercase?: boolean;
  requireNumber?: boolean;
  requireSpecialChar?: boolean;
  businessHoursOnly?: boolean;
  allowedHoursStart?: number | null;
  allowedHoursEnd?: number | null;
  allowedDays?: number[];
  timezone?: string | null;
}
```

**Response:** `SecurityPolicy`

---

### POST `/auth-policy/reset`
Reset security policies to defaults.

**Response:** `SecurityPolicy[]`

---

## Notes

### Mock/Unimplemented Endpoints

The following endpoints are currently using mock data and are not yet implemented in the backend:

1. **Application Settings**
   - `GET /settings/application` - Uses mock data
   - `PUT /settings/application` - Uses mock data

2. **KYC Settings**
   - `GET /settings/kyc` - Uses mock data
   - `PUT /settings/kyc` - Uses mock data

3. **System Settings**
   - `GET /settings/system` - Uses mock data
   - `PUT /settings/system` - Uses mock data

4. **Rate Limiting Settings**
   - `GET /settings/rate-limiting` - Uses mock data
   - `PUT /settings/rate-limiting` - Uses mock data

These endpoints are documented in the service files but are commented out and use mock data until backend implementation is ready.

---

## Error Responses

All endpoints may return error responses in the following format:

```typescript
{
  message: string;
  error?: string;
  statusCode?: number;
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

---

## Authentication

All API requests require authentication via HTTP-only cookies. The authentication cookie is set by the backend when a user successfully logs in via `/auth/login`.

The axios instance (`@/lib/axios`) automatically includes cookies in all requests via `withCredentials: true`.

---

*Last Updated: Generated from admin frontend codebase scan*
