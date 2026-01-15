# Client Frontend API Endpoints Documentation

**Base URL**: `process.env.NEXT_PUBLIC_API_URL` (default: `http://localhost:40003/api`)

**Authentication**: All endpoints (except auth endpoints) require authentication via HTTP-only cookie (`_sghs_userId`). The cookie is automatically sent with requests via `withCredentials: true`.

---

## Table of Contents

1. [Authentication Endpoints](#authentication-endpoints)
2. [User Management Endpoints](#user-management-endpoints)
3. [KYC Endpoints](#kyc-endpoints)
4. [Balance & Stats Endpoints](#balance--stats-endpoints)
5. [Transaction Endpoints](#transaction-endpoints)
6. [Wallet Endpoints](#wallet-endpoints)
7. [Fiat Account Endpoints](#fiat-account-endpoints)
8. [Payment Account Endpoints](#payment-account-endpoints)
9. [Limits Endpoints](#limits-endpoints)
10. [Blockchain Config Endpoints](#blockchain-config-endpoints)

---

## Authentication Endpoints

### POST `/auth/signup`

**Description**: Register a new user account

**Request Body**:
```typescript
{
  email: string;
  password: string;
  accountType: "STANDARD" | "BUSINESS";
  // ... other signup fields
}
```

**Response**:
```typescript
{
  message: string;
}
```

**Service**: `authService.signup()`

---

### POST `/auth/verify-token`

**Description**: Verify email verification token

**Request Body**:
```typescript
{
  token: string;
}
```

**Response**:
```typescript
{
  // VerifyTokenResponse
  valid: boolean;
  email?: string;
  // ... other fields
}
```

**Service**: `authService.verifyToken()`

---

### POST `/auth/verify-account`

**Description**: Verify account with token

**Request Body**:
```typescript
{
  token: string;
}
```

**Response**:
```typescript
{
  message: string;
  userId: string;
  email: string;
  accountType: string;
}
```

**Service**: `authService.verifyAccount()`

---

### POST `/auth/complete-signup`

**Description**: Complete user signup with additional information

**Request Body**:
```typescript
{
  token: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  dateOfBirth: Date;
  country: string;
  // ... other user fields (see ICreateUsersDto)
}
```

**Response**: `UsersResponseDto`

**Service**: `authService.completeSignup()`

---

### POST `/auth/login`

**Description**: Login with email and password

**Request Body**:
```typescript
{
  email: string;
  password: string;
}
```

**Response**:
```typescript
// LoginResponse
{
  user: {
    id: string;
    email: string;
    fullName: string;
  };
}
// OR mfaRequiredResponse if MFA is enabled
{
  requiresMfa: true;
  tempToken: string;
}
```

**Service**: `authService.login()`

---

### GET `/auth/me`

**Description**: Get current authenticated user

**Request**: No body

**Response**: `UsersResponseDto`

**Service**: `authService.me()`

**Note**: Also used by middleware for session refresh

---

### POST `/auth/logout`

**Description**: Logout user (clears session cookie)

**Request**: No body

**Response**: No body (204)

**Service**: `authService.logout()`

---

### GET `/auth/mfa/status`

**Description**: Get MFA status for current user

**Request**: No body

**Response**:
```typescript
{
  enabled: boolean;
}
```

**Service**: `authService.getMFAStatus()`

---

### POST `/auth/mfa/setup`

**Description**: Initiate MFA setup

**Request**: No body

**Response**:
```typescript
{
  // SetupResponse
  secret: string;
  qrCode: string;
  backupCodes: string[];
}
```

**Service**: `authService.setupMFA()`

---

### POST `/auth/mfa/confirm`

**Description**: Confirm and enable MFA

**Request Body**:
```typescript
{
  token: string; // TOTP code
}
```

**Response**: `boolean`

**Service**: `authService.confirmAndEnableMfa()`

---

### POST `/auth/mfa/disable`

**Description**: Disable MFA

**Request Body**:
```typescript
{
  token: string; // TOTP code for verification
}
```

**Response**: `boolean`

**Service**: `authService.useDisableMFA()`

---

### POST `/auth/verify-mfa`

**Description**: Verify MFA code during login

**Request Body**:
```typescript
{
  tempToken: string;
  mfaCode: string;
}
```

**Response**:
```typescript
{
  fullToken: string;
}
```

**Service**: `authService.verifyMfaLogin()`

---

## User Management Endpoints

### GET `/users/balances`

**Description**: Get user balances (fiat and token)

**Request**: No body

**Query Parameters**: None

**Response**:
```typescript
{
  fiat: {
    available: number;
    pending: number;
    currency: string;
  };
  token: {
    balance: number;
    perChain: Array<{
      chainId: string;
      chainName: string;
      balance: number;
      platformTracked: {
        minted: number;
        burned: number;
        net: number;
      };
      externalActivity: {
        detected: boolean;
        difference: number;
        explanation: string;
      };
      lastSynced: string | null;
    }>;
    platformTracked: {
      minted: number;
      burned: number;
      net: number;
    };
    externalActivity: {
      detected: boolean;
      difference: number;
      explanation: string;
    };
    currency: string;
    lastSynced: string | null;
  };
}
```

**Service**: `balancesService.getBalances()`

---

## KYC Endpoints

### POST `/kyc/submit`

**Description**: Submit KYC application

**Request Body**: `FormData` (multipart/form-data)

**For Individual Accounts**:
```typescript
FormData {
  userType: "individual";
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth: string;
  nationality: string;
  idType: "NATIONAL_ID" | "PASSPORT" | "DRIVERS_LICENSE";
  idNumber: string;
  idExpiryDate?: string;
  address: string;
  city: string;
  country: string;
  emailAddress: string;
  phoneNumber: string;
  occupation: string;
  sourceOfFunds: string;
  idDocumentFront: File;
  idDocumentBack: File;
  selfieVerification: File;
  proofOfAddress: File;
  submittedAt: string; // ISO date string
}
```

**For Business Accounts**:
```typescript
FormData {
  userType: "business";
  businessProfileId: string;
  legalEntityName: string;
  businessRegistrationNumber: string;
  businessType: string;
  taxIdentificationNumber: string;
  registeredAddress: string;
  operationalAddress?: string;
  contactEmail: string;
  contactPhoneNumber: string;
  sourceOfFunds: string;
  representativeName: string;
  representativePosition: string;
  representativeIdType: string;
  representativeIdNumber: string;
  directors: string; // JSON stringified array
  shareholders: string; // JSON stringified array
  authorizedSignatories: string; // JSON stringified array
  proofOfAddress: File;
  certificateOfIncorporation: File;
  submittedAt: string; // ISO date string
}
```

**Response**: KYC submission response

**Service**: Used directly in `multistep-form.tsx` and `resubmission-dialog.tsx`

**Note**: For resubmissions, additional fields:
- `isResubmission: "true"`
- `kycId?: string`
- `userId?: string`
- `actionType?: string`

---

### GET `/kyc/details`

**Description**: Get current user's KYC details and status

**Request**: No body

**Response**:

**For Individual Accounts**:
```typescript
{
  id: string;
  userId: string;
  status: {
    overall: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
    progress: number; // 0-100
  };
  personalInfo: {
    firstName: string;
    lastName: string;
    middleName?: string;
    dateOfBirth: string;
    nationality: string;
  };
  addressInfo: {
    address: string;
    city: string;
    country: string;
  };
  identityDocument: {
    type: "NATIONAL_ID" | "PASSPORT" | "DRIVERS_LICENSE";
    number: string;
    expiryDate?: string;
  };
  documents: {
    idFront: string; // URL
    idBack: string; // URL
    selfie: string; // URL
    proofOfAddress: string; // URL
  };
  verificationSteps: Array<{
    step: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    completedAt?: string;
    notes?: string;
  }>;
  submittedAt: string;
  reviewedAt?: string;
  expiresAt?: string;
}
```

**For Business Accounts**:
```typescript
{
  id: string;
  businessProfileId: string;
  businessProfile: {
    id: string;
    legalEntityName: string;
    businessRegistrationNumber: string;
    businessType: string;
    // ... other business profile fields
  };
  businessInformation: {
    legalEntityName: string;
    businessRegistrationNumber: string;
    businessType: string;
    taxIdentificationNumber: string;
    registeredAddress: string;
    operationalAddress?: string;
    contactEmail: string;
    contactPhoneNumber: string;
    sourceOfFunds: string;
  };
  personnel: {
    directors: Array<{
      name: string;
      nationality: string;
      idType: string;
      idNumber: string;
      position?: string;
      dateOfBirth?: string;
    }>;
    authorizedSignatories: Array<{
      name: string;
      position: string;
      idType: string;
      idNumber: string;
      dateOfBirth?: string;
    }>;
    beneficialOwners: Array<{
      name: string;
      ownership: string;
      type: string;
      nationality?: string;
      idType?: string;
      idNumber?: string;
    }>;
  };
  representative: {
    name: string;
    position: string;
    idType: string;
    idNumber: string;
  };
  documents: {
    registration: {
      certificateOfIncorporation: string; // URL
      taxCertificate?: string; // URL
      articlesOfAssociation?: string; // URL
      tradingLicense?: string; // URL
      sectorLicense?: string; // URL
    };
    address: {
      proofOfBusinessAddress: string; // URL
      utilityBill?: string; // URL
      bankStatement?: string; // URL
    };
    representative: {
      idFront: string; // URL
      idBack?: string; // URL
      proofOfAuthority?: string; // URL
    };
    governance?: {
      boardResolution?: string; // URL
    };
  };
  status: {
    overall: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
    progress: number; // 0-100
  };
  verificationSteps: Array<{
    step: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    completedAt?: string;
    notes?: string;
  }>;
  submittedAt: string;
  reviewedAt?: string;
  expiresAt?: string;
}
```

**Service**: `kycApi.getKycDetails()`

**Error Responses**:
- `404 Not Found`: KYC record not found (user hasn't submitted KYC yet)

**Note**: Returns different response structures based on account type (STANDARD vs BUSINESS). For users who haven't submitted KYC, returns 404.

---

## Balance & Stats Endpoints

### GET `/transactions/fiat/stats`

**Description**: Get user transaction statistics

**Request**: No body

**Query Parameters**: None

**Response**:
```typescript
{
  fiat: {
    currentBalance: number;
    pendingBalance: number;
    lifetimeDeposits: number;
    lifetimeConverted: number;
    currency: string;
  };
  token: {
    currentBalance: number;
    lifetimeMinted: number;
    lifetimeBurned: number;
    currency: string;
  };
  deposits: {
    count: number;
    total: number;
    currency: string;
  };
  mints: {
    count: number;
    total: number;
    currency: string;
  };
  redemptions: {
    count: number;
    totalTokens: number;
    totalFiat: number;
    totalFees: number;
    tokenCurrency: string;
    fiatCurrency: string;
  };
  summary: {
    totalTransactions: number;
    netFiatFlow: number;
    netTokenFlow: number;
  };
}
```

**Service**: `userStatsService.getUserStats()` / `userStatsService.getFullStats()`

---

## Transaction Endpoints

### GET `/transactions/fiat/deposits`

**Description**: Get deposit transaction history

**Request**: No body

**Query Parameters**: 
- `status?`: Filter by status (optional)

**Response**:
```typescript
{
  deposits: Array<{
    id: string;
    amount: number | string;
    currency: string;
    reference: string;
    description: string;
    status: "PENDING" | "POSTED" | "FAILED" | "CANCELLED";
    account: {
      accountName: string;
      provider: string;
      type: "BANK" | "MOMO";
    };
    createdAt: string;
    completedAt?: string;
  }>;
  total: number;
}
```

**Service**: `transactionHistoryService.getTransactionHistory()`

**Note**: Pagination is handled client-side as backend doesn't support limit/offset

---

### POST `/transactions/fiat/deposit/initiate`

**Description**: Initiate a fiat deposit

**Request Body**:
```typescript
{
  fiatAmount: number | string;
  fiatAccountId: string;
  paymentMethod: "BANK_TRANSFER" | "MOBILE_MONEY";
  paymentAccountId: string;
  referenceNumber?: string;
}
```

**Response**:
```typescript
{
  id: string; // depositId
  // OR
  depositId: string;
  // OR nested in data/deposit
}
```

**Service**: Used directly in deposit form components

---

### GET `/transactions/token/mints`

**Description**: Get mint transaction history

**Request**: No body

**Query Parameters**:
- `limit?`: number (pagination)
- `offset?`: number (pagination)

**Response**:
```typescript
{
  transactions: Array<{
    id: string;
    amount: number | string;
    currency: string;
    reference: string;
    description: string;
    status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
    metadata?: {
      balanceAfter?: number;
    };
    createdAt: string;
    confirmedAt?: string;
    completedAt?: string;
  }>;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}
```

**Service**: `transactionHistoryService.getMintsHistory()`

---

### POST `/transactions/token/mint`

**Description**: Mint sGHS tokens

**Request Body**:
```typescript
{
  amount: string;
  chainId: string;
  walletId: string;
  fiatAccountId: string;
  idempotencyKey?: string; // Auto-generated if not provided
}
```

**Response**:
```typescript
{
  id: string;
  amount: string;
  chainId: string;
  walletId: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  transactionHash?: string;
  createdAt: string;
}
```

**Service**: `mintService.mint()`

---

### GET `/transactions/redeem/redemptions`

**Description**: Get redemption transaction history

**Request**: No body

**Query Parameters**:
- `status?`: Filter by status (optional)

**Response**:
```typescript
{
  redemptions: Array<{
    id: string;
    cryptoAmount: number | string;
    fiatAmount?: number;
    status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
    payoutReference?: string;
    description?: string;
    fiatAccount?: {
      accountName: string;
      provider: string;
      type: "BANK" | "MOMO";
    };
    createdAt: string;
    receivedAt?: string;
    completedAt?: string;
    burnedAt?: string;
  }>;
  total: number;
}
```

**Service**: `transactionHistoryService.getRedemptionHistory()`

**Note**: Pagination is handled client-side as backend doesn't support limit/offset

---

### POST `/transactions/redeem/initialize`

**Description**: Initialize redemption (get preview)

**Request Body**:
```typescript
{
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}
```

**Response**:
```typescript
{
  preview: {
    cryptoAmount: number;
    processingFee: number;
    fiatAmount: number;
    exchangeRate: number;
    currency: string;
  };
  details: {
    fromWallet: {
      address: string;
      label: string;
    };
    toAccount: {
      type: "BANK" | "MOMO";
      provider: string;
      accountNumber: string;
      accountName: string;
    };
    chain: {
      chainId: string;
      name: string;
    };
  };
  fees: {
    processingFee: number;
    processingFeeRate: string;
    estimatedGasFee: string;
  };
  timeline: {
    step1: string;
    step2: string;
    step3: string;
    totalTime: string;
  };
  message: string;
}
```

**Service**: `redeemService.initialize()`

---

### POST `/transactions/redeem/confirm`

**Description**: Confirm redemption (get burn address)

**Request Body**:
```typescript
{
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}
```

**Response**:
```typescript
{
  redemptionId: string;
  status: string;
  burnAddress: {
    address: string;
    chainId: string;
    chainName: string;
    network: string;
  };
  amountToSend: {
    amount: number;
    currency: string;
    displayAmount: string;
  };
  youWillReceive: {
    amount: number;
    currency: string;
    displayAmount: string;
    account: {
      provider: string;
      accountNumber: string;
      accountName: string;
    };
  };
  instructions: string[];
  warnings: string[];
  fees: {
    processingFee: number;
    processingFeeRate: string;
    estimatedGasFee: string;
  };
  blockExplorer: string;
  expiresAt: string;
}
```

**Service**: `redeemService.confirm()`

---

### GET `/transactions/redeem/redemptions/:redemptionId/status`

**Description**: Get redemption status

**Request**: No body

**Path Parameters**:
- `redemptionId`: string

**Response**:
```typescript
{
  redemptionId: string;
  status: string;
  statusDetails: {
    step: number;
    message: string;
    progress: number;
    icon: string;
    canCancel: boolean;
  };
  amounts: {
    cryptoAmount: number;
    fiatAmount: number;
    processingFee: number;
    currency: string;
  };
  burnAddress: {
    address: string;
    chainId: string;
  };
  transactions: {
    userTxHash: string | null;
    burnTxHash: string | null;
    userBlockNumber: number | null;
    burnBlockNumber: number | null;
  };
  timeline: {
    initiated: string;
    userConfirmed: string | null;
    tokensReceived: string | null;
    approved: string | null;
    burned: string | null;
    completed: string | null;
    failed: string | null;
  };
  wallet: {
    address: string;
    label: string;
  };
  fiatAccount: {
    type: "BANK" | "MOMO";
    provider: string;
    accountNumber: string;
    accountName: string;
  };
  payout: any | null;
  shouldPoll: boolean;
  pollInterval: number;
  nextAction: string;
}
```

**Service**: `redeemService.getStatus()`

---

### POST `/transactions/redeem/redemptions/:redemptionId/verify-transaction`

**Description**: Verify redemption transaction hash

**Request Body**:
```typescript
{
  txHash: string;
}
```

**Path Parameters**:
- `redemptionId`: string

**Response**:
```typescript
{
  message: string;
  // ... other verification response fields
}
```

**Service**: Used directly in verify transaction dialogs

---

## Wallet Endpoints

### GET `/wallet`

**Description**: Get all user wallets

**Request**: No body

**Response**:
```typescript
// Can return array directly or object
Array<Wallet> | {
  wallets: Wallet[];
  total: number;
}

// Wallet type:
{
  id: string;
  userId?: string;
  address: string;
  preferredChainId: string;
  isVerified: boolean;
  isActive: boolean;
  isDefault: boolean;
  label: string;
  description?: string | null;
  verificationToken?: string;
  verifiedAt?: string;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}
```

**Service**: `walletService.getWallets()`

---

### GET `/wallet/:walletId`

**Description**: Get wallet by ID

**Request**: No body

**Path Parameters**:
- `walletId`: string

**Response**: `Wallet`

**Service**: `walletService.getWalletById()`

---

### POST `/wallet/link`

**Description**: Link a new wallet

**Request Body**:
```typescript
{
  address: string;
  preferredChainId: string;
  label: string;
}
```

**Response**:
```typescript
{
  id: string;
  address: string;
  preferredChainId: string;
  isVerified: boolean;
  verificationToken: string;
  label: string;
  message: string;
  nextStep: string;
}
```

**Service**: `walletService.linkWallet()`

---

### POST `/wallet/verify/:walletId`

**Description**: Verify wallet ownership

**Request Body**:
```typescript
{
  verificationToken: string;
}
```

**Path Parameters**:
- `walletId`: string

**Response**:
```typescript
{
  success: boolean;
  message: string;
  walletId: string;
  address: string;
  isVerified: boolean;
  verifiedAt: string;
}
```

**Service**: `walletService.verifyWallet()`

---

### PATCH `/wallet/:walletId/default`

**Description**: Set wallet as default

**Request**: No body

**Path Parameters**:
- `walletId`: string

**Response**:
```typescript
{
  success: boolean;
  message: string;
  walletId: string;
  address: string;
  isDefault: boolean;
}
```

**Service**: `walletService.setDefaultWallet()`

---

### PATCH `/wallet/:walletId/primary-chain`

**Description**: Set preferred chain for wallet

**Request Body**:
```typescript
{
  chainId: string;
}
```

**Path Parameters**:
- `walletId`: string

**Response**:
```typescript
{
  success: boolean;
  message: string;
  walletId: string;
  preferredChainId: string;
  chainName: string;
}
```

**Service**: `walletService.setPreferredChain()`

---

### DELETE `/wallet/:walletId`

**Description**: Delete wallet

**Request**: No body

**Path Parameters**:
- `walletId`: string

**Response**:
```typescript
{
  success: boolean;
  message: string;
  walletId: string;
}
```

**Service**: `walletService.deleteWallet()`

---

## Fiat Account Endpoints

### GET `/fiat-accounts`

**Description**: Get all user fiat accounts

**Request**: No body

**Response**:
```typescript
// Can return array directly or object
Array<FiatAccount> | {
  accounts: FiatAccount[];
}

// FiatAccount type:
{
  id: string;
  type: "BANK" | "MOMO";
  accountName: string;
  accountNumber: string;
  provider: string;
  currency: string;
  balance?: string;
  isDefault: boolean;
  isActive: boolean;
  label?: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
}
```

**Service**: `fiatAccountsService.getFiatAccounts()`

---

### GET `/fiat-accounts/banks`

**Description**: Get list of available banks

**Request**: No body

**Response**:
```typescript
Array<{
  name: string;
  value: string; // bank code
  code?: string;
}>
```

**Service**: Used directly in add fiat account forms

---

### POST `/fiat-accounts`

**Description**: Create a new fiat account

**Request Body**:
```typescript
{
  type: "BANK" | "MOMO";
  accountName: string;
  accountNumber: string;
  provider: string;
  currency: string;
  label?: string;
  description?: string;
}
```

**Response**:
```typescript
{
  id: string;
  account?: {
    id: string;
    // ... other account fields
  };
  message?: string;
}
```

**Service**: Used directly in fiat account forms

---

### POST `/fiat-accounts/verify/:accountId`

**Description**: Verify fiat account with verification code

**Request Body**:
```typescript
{
  verificationCode: string;
}
```

**Path Parameters**:
- `accountId`: string

**Response**: Verification response

**Service**: Used directly in fiat account verification dialogs

---

## Payment Account Endpoints

### GET `/payment-accounts`

**Description**: Get all platform payment accounts

**Request**: No body

**Response**:
```typescript
// Can return array directly or object
Array<PaymentAccount> | {
  accounts: PaymentAccount[];
}

// PaymentAccount type:
{
  id: string;
  type: "BANK_TRANSFER" | "MOBILE_MONEY";
  accountName: string;
  accountNumber: string;
  provider: string;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}
```

**Service**: `paymentAccountsService.getPaymentAccounts()`

---

## Limits Endpoints

### GET `/limits`

**Description**: Get user transaction limits

**Request**: No body

**Response**:
```typescript
{
  dailyMintLimit?: string;
  dailyMintRemaining?: number;
  dailyMintUsed?: string;
  dailyMinted?: string;
  monthlyMintLimit?: string;
  monthlyMintRemaining?: number;
  monthlyMintUsed?: string;
  monthlyMinted?: string;
  singleMintLimit?: string;
  dailyRedemptionLimit?: string;
  dailyRedemptionRemaining?: number;
  dailyWithdrawn?: string;
  monthlyRedemptionLimit?: string;
  monthlyRedemptionRemaining?: number;
  monthlyWithdrawn?: string;
  singleRedemptionLimit?: string;
  minimumDeposit?: number;
}
```

**Service**: `limitsService.getLimits()`

---

## Blockchain Config Endpoints

### GET `/blockchain-config/active-chains`

**Description**: Get all active blockchain chains

**Request**: No body

**Response**:
```typescript
// Can return array directly or object
Array<Chain> | {
  chains: Chain[];
  total: number;
}

// Chain type:
{
  chainId: string;
  chainIdHex: string;
  name: string;
  shortName: string;
  rpcUrl: string;
  rpcUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  blockExplorer: string;
  blockExplorerApi: string;
  isTestnet: boolean;
  isActive: boolean;
  gasPrice: {
    min: string;
    max: string;
  };
}
```

**Service**: `walletService.getActiveChains()`

---

### GET `/blockchain-config/burn-addresses`

**Description**: Get burn addresses for all chains

**Request**: No body

**Response**:
```typescript
Array<{
  chainId: string;
  chainName: string;
  address: string;
  qrCode?: string;
  instructions: string[];
}>
```

**Service**: `redeemService.getBurnAddresses()`

---

## Error Handling

All endpoints follow standard HTTP status codes:

- **200**: Success
- **201**: Created
- **204**: No Content (successful deletion)
- **400**: Bad Request (validation errors)
- **401**: Unauthorized (session expired/invalid)
- **403**: Forbidden (insufficient permissions)
- **404**: Not Found
- **500**: Internal Server Error

**Error Response Format**:
```typescript
{
  message: string;
  error?: string;
  statusCode?: number;
}
```

**Session Refresh**: The axios interceptor automatically attempts to refresh the session via `/auth/me` on 401 errors before redirecting to login.

---

## Notes

1. **Authentication**: All authenticated endpoints require the `_sghs_userId` cookie to be present. This is handled automatically by the axios instance.

2. **Content-Type**: 
   - Most endpoints use `application/json`
   - KYC submission uses `multipart/form-data`

3. **Pagination**: 
   - Mint transactions support server-side pagination (`limit`, `offset`)
   - Deposit and redemption transactions require client-side pagination

4. **Response Formats**: Some endpoints may return data in different formats (array vs object). The services handle this normalization.

5. **Idempotency**: Mint requests automatically generate an `idempotencyKey` if not provided.

6. **File Uploads**: KYC submission accepts multiple file types (images, PDFs) with a max size of 10MB per file.

---

*Last Updated: December 2024*

