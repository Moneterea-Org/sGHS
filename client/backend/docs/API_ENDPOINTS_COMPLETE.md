# Complete API Endpoints Documentation

This document lists ALL API endpoints in the backend with complete request/response payloads, query parameters, path parameters, and authentication requirements.

---

## Table of Contents

1. [Auth Endpoints](#auth-endpoints)
2. [User Endpoints](#user-endpoints)
3. [KYC Endpoints](#kyc-endpoints)
4. [Fiat Account Endpoints](#fiat-account-endpoints)
5. [Wallet Endpoints](#wallet-endpoints)
6. [Fiat Transaction Endpoints](#fiat-transaction-endpoints)
7. [Token Transaction Endpoints](#token-transaction-endpoints)
8. [Redemption Endpoints](#redemption-endpoints)
9. [Payment Account Endpoints](#payment-account-endpoints)
10. [MFA Service Endpoints](#mfa-service-endpoints)
11. [Limits Endpoints](#limits-endpoints)
12. [Blockchain Config Endpoints](#blockchain-config-endpoints)
13. [Documents Endpoints](#documents-endpoints)
14. [Audit Logs Endpoints](#audit-logs-endpoints)
15. [App Endpoints](#app-endpoints)

---

## Auth Endpoints

**Base Path:** `/auth`

### 1. POST /auth/signup
**Description:** Sign up a new user  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  email: string;                    // Valid email address
  phone: string;                    // Phone number
  password: string;                 // Strong password (validated)
  accountType: "STANDARD" | "BUSINESS";
  firstName: string;
  lastName: string;
  middleName?: string;              // Optional
  dateOfBirth: string;             // ISO date string (YYYY-MM-DD)
  gender?: string;                 // Optional
  // Business fields (required if accountType === "BUSINESS")
  businessName?: string;
  registrationNumber?: string;
  businessType?: BusinessType;     // Enum from Prisma
  businessPhone?: string;
  businessEmail?: string;
  // Legal agreements
  termsAccepted: boolean;
  privacyPolicyAccepted: boolean;
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  // User data or verification token
}
```

---

### 2. POST /auth/login
**Description:** Login with email and password  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  email: string;
  password: string;
}
```

**Response:** `200 OK`
```typescript
// If MFA not required:
{
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    profileImage: unknown;
  }
}

// If MFA required:
{
  status: "MFA_REQUIRED";
  message: string;
  mfaToken: string;  // Temporary token for MFA verification
}
```

**Cookies Set:**
- `_sghs_userId` (if login successful)
- `_sghs_mfa_temp` (if MFA required)

---

### 3. POST /auth/verify-account
**Description:** Verify user registration token  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  token: string;  // Verification token from email
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  // Account verification result
}
```

---

### 4. POST /auth/request-verification
**Description:** Request a new verification email  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  email: string;
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 5. POST /auth/logout
**Description:** Logout from current device  
**Auth Required:** ✅ Yes (via cookie `_sghs_userId`)  
**Request Body:** None  
**Cookies:** Requires `_sghs_userId` cookie

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

**Cookies Cleared:**
- `_sghs_userId`
- `_sghs_mfa_temp` (if exists)

---

### 6. DELETE /auth/sessions
**Description:** Logout from all devices  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None  
**Headers:** `Authorization: Bearer <token>`

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 7. GET /auth/me
**Description:** Get current authenticated user details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None  
**Headers:** `Authorization: Bearer <token>`

**Response:** `200 OK`
```typescript
{
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  emailVerified: boolean;
  kycStatus: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "FAILED";
  accountType: "STANDARD" | "BUSINESS";
  mfaEnabled?: boolean;
  businessProfile?: {
    id: string;
    businessName: string;
    businessType: string;
    registrationNumber: string;
  };
  fiatAccounts?: Array<{
    accountNumber: string;
    type: string;
    accountName: string;
    currency: string;
  }>;
  // ... other user fields from UsersResponseDto
}
```

---

### 8. POST /auth/verify-mfa
**Description:** Verify MFA code after initial login  
**Auth Required:** ❌ No (but requires MFA temp token)  
**Request Body:**
```typescript
{
  mfaToken: string;  // From login response
  mfaCode: string;   // 6-digit TOTP code
}
```

**Response:** `200 OK`
```typescript
{
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    profileImage: unknown;
  }
}
```

**Cookies Set:**
- `_sghs_userId` (session cookie)

---

## User Endpoints

**Base Path:** `/users`

### 1. PATCH /users/account-image
**Description:** Update the authenticated user's account image  
**Auth Required:** ✅ Yes (SessionAuthGuard + PermissionsGuard)  
**Content-Type:** `multipart/form-data`  
**Request Body:**
```typescript
{
  file: File;  // Image file (Express.Multer.File)
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  imageUrl: string;
  imageData: {
    publicId: string;
    format: string;
    width: number;
    height: number;
    bytes: number;
  };
}
```

---

### 2. PATCH /users/password
**Description:** Change the authenticated user's password  
**Auth Required:** ✅ Yes (SessionAuthGuard + PermissionsGuard)  
**Request Body:**
```typescript
{
  currentPassword: string;
  newPassword: string;  // Min 8 characters
}
```

**Response:** `204 No Content`

---

### 3. POST /users/request-password-reset
**Description:** Request password reset email  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  email: string;
}
```

**Response:** `200 OK`
```typescript
{
  message: string;  // "If an account exists with this email, a password reset link has been sent"
}
```

---

### 4. GET /users/balances
**Description:** Get user balances  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  availableBalance: number;
  pendingBalance: number;
}
```

---

### 5. POST /users/reset-password
**Description:** Reset password using token from email  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  token: string;           // Reset token from email
  newPassword: string;     // Min 12 characters
}
```

**Response:** `200 OK`
```typescript
{
  message: string;  // "Password reset successfully. You can now login with your new password."
}
```

---

### 6. GET /users/transaction-limits
**Description:** Get user transaction limits  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Transaction limits object
  // Structure depends on LimitsService implementation
}
```

---

## KYC Endpoints

**Base Path:** `/kyc`

### 1. POST /kyc/submit
**Description:** Submit KYC for verification  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Content-Type:** `multipart/form-data`  
**Request Body:**

**For STANDARD accounts:**
```typescript
// FormData fields:
{
  // Files (Express.Multer.File[])
  idDocumentFront: File;           // Required
  idDocumentBack?: File;            // Optional (not needed for passport)
  selfieVerification: File;         // Required
  proofOfAddress: File;             // Required
  
  // Text fields (all strings)
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth: string;              // ISO date string
  nationality: string;
  address: string;
  city: string;
  country: string;
  idNumber: string;
  idType: "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE";
  idExpiryDate?: string;           // ISO date string, optional
}
```

**For BUSINESS accounts:**
```typescript
// FormData fields:
{
  // Files (Express.Multer.File[])
  certificateOfIncorporation?: File;
  taxCertificate?: File;
  articlesOfAssociation?: File;
  tradingLicense?: File;
  sectorLicense?: File;
  utilityBill?: File;
  bankStatement?: File;
  boardResolution?: File;
  representativeIdFront?: File;
  representativeIdBack?: File;
  representativeProofOfAuthority?: File;
  proofOfAddress?: File;            // Used as proofOfBusinessAddressUrl
  
  // Text fields (all strings)
  businessProfileId: string;
  legalEntityName: string;
  businessRegistrationNumber: string;
  businessType: BusinessType;       // Enum from Prisma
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
  
  // JSON stringified arrays
  beneficialOwners: string;        // JSON string of BeneficialOwnerDto[]
  directors: string;                 // JSON string of BeneficialOwnerDto[]
  authorizedSignatories: string;    // JSON string of BeneficialOwnerDto[]
}

// BeneficialOwnerDto structure:
{
  name: string;
  dateOfBirth: string;              // ISO date string
  nationality: string;
  ownershipPercentage: string;       // e.g., "35%"
  residentialAddress: string;
  idType: "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE";
  idNumber: string;
  idDocumentFrontUrl: Express.Multer.File;
  idDocumentBackUrl?: Express.Multer.File;
  proofOfAddressUrl?: Express.Multer.File;
  userId?: string;                  // If they're already a user
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  kycId: string;
  status: string;
}
```

---

### 2. GET /kyc/details
**Description:** Get current user's KYC details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
// For STANDARD accounts:
{
  id: string;
  userId: string;
  status: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "FAILED";
  // ... other KYC fields
}

// For BUSINESS accounts:
{
  id: string;
  userId: string;
  status: string;
  businessProfileId: string;
  // ... business KYC fields
}
```

---

## Fiat Account Endpoints

**Base Path:** `/fiat-accounts`

### 1. GET /fiat-accounts/banks
**Description:** Get supported banks  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Array of bank objects
  // Structure depends on FiatAccountService.getSupportedBanks()
}
```

---

### 2. GET /fiat-accounts/providers/momo
**Description:** Get supported MoMo providers  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Array of MoMo provider objects
  // Structure depends on FiatAccountService.getSupportedMoMoProviders()
}
```

---

### 3. POST /fiat-accounts
**Description:** Allow-list a new fiat account  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  type: "BANK" | "MOBILE_MONEY";   // FiatAccountType enum
  accountName: string;
  accountNumber: string;
  provider: string;                 // Bank name or MoMo provider
  currency?: string;                // Optional, default "GHS"
  label?: string;                   // Optional
  description?: string;             // Optional
}
```

**Response:** `201 Created`
```typescript
{
  id: string;
  accountName: string;
  accountNumber: string;
  type: string;
  provider: string;
  currency: string;
  isVerified: boolean;
  isDefault: boolean;
  // ... other account fields
}
```

---

### 4. GET /fiat-accounts
**Description:** Get all fiat accounts  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  type?: "BANK" | "MOBILE_MONEY";  // Optional filter
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  accountName: string;
  accountNumber: string;
  type: string;
  provider: string;
  currency: string;
  isVerified: boolean;
  isDefault: boolean;
  // ... other account fields
}>
```

---

### 5. GET /fiat-accounts/default/:type
**Description:** Get default account by type  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  type: "BANK" | "MOBILE_MONEY";   // FiatAccountType enum
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  accountName: string;
  accountNumber: string;
  type: string;
  provider: string;
  currency: string;
  isVerified: boolean;
  isDefault: boolean;
  // ... other account fields
}
```

---

### 6. POST /fiat-accounts/verify/:fiatAccountId
**Description:** Verify fiat account ownership  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  fiatAccountId: string;
}
```

**Request Body:**
```typescript
{
  verificationCode: string;  // Code sent to account
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  verified: boolean;
}
```

---

### 7. GET /fiat-accounts/:id
**Description:** Get account details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  accountName: string;
  accountNumber: string;
  type: string;
  provider: string;
  currency: string;
  isVerified: boolean;
  isDefault: boolean;
  // ... other account fields
}
```

---

### 8. GET /fiat-accounts/:id/transactions
**Description:** Get account transaction history  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  // ... other transaction fields
}>
```

---

### 9. PATCH /fiat-accounts/:id
**Description:** Update account details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;
}
```

**Request Body:**
```typescript
{
  accountName?: string;
  label?: string;
  description?: string;
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  accountName: string;
  // ... updated account fields
}
```

---

### 10. PATCH /fiat-accounts/:id/set-default
**Description:** Set as default account  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;
}
```

**Request Body:** None

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 11. DELETE /fiat-accounts/:id
**Description:** Delete account  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;
}
```

**Request Body:** None

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

## Wallet Endpoints

**Base Path:** `/wallet`

### 1. POST /wallet/link
**Description:** Link your existing wallet address  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  address: string;                  // Ethereum address (checksummed)
  preferredChainId: string;         // "1" | "42161" | "137" | "10" | "8453"
  label?: string;                   // Optional, max 50 chars
}
```

**Response:** `201 Created`
```typescript
{
  id: string;
  address: string;
  chainId: string;
  isVerified: boolean;
  verificationToken: string;        // For verification step
  // ... other wallet fields
}
```

---

### 2. POST /wallet/verify/:walletId
**Description:** Verify wallet ownership  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  walletId: string;
}
```

**Request Body:**
```typescript
{
  verificationToken: string;        // Max 8 characters (from link response)
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
  verified: boolean;
}
```

---

### 3. GET /wallet
**Description:** Get all your linked wallets  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  address: string;
  chainId: string;
  isVerified: boolean;
  isDefault: boolean;
  label?: string;
  // ... other wallet fields
}>
```

---

### 4. GET /wallet/:walletId
**Description:** Get specific wallet details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  walletId: string;
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  address: string;
  chainId: string;
  isVerified: boolean;
  isDefault: boolean;
  label?: string;
  // ... other wallet fields
}
```

---

### 5. PATCH /wallet/:walletId/default
**Description:** Set wallet as default  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  walletId: string;
}
```

**Request Body:** None

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 6. PATCH /wallet/:walletId/primary-chain
**Description:** Set preferred chain for wallet  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  walletId: string;
}
```

**Request Body:**
```typescript
{
  chainId: string;                  // "1" | "42161" | "137" | "10" | "8453"
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 7. DELETE /wallet/:walletId
**Description:** Delete wallet  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  walletId: string;
}
```

**Request Body:** None

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

## Fiat Transaction Endpoints

**Base Path:** `/transactions/fiat`

### 1. POST /transactions/fiat/deposit/initiate
**Description:** Initiate manual deposit  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  fiatAmount: number;               // Min 10 GHS
  fiatAccountId: string;
  paymentMethod?: PaymentMethod;    // Optional, default "BANK_TRANSFER"
  paymentAccountId?: string;        // Optional
  referenceNumber: string;          // Reference for the deposit
}
```

**Response:** `201 Created`
```typescript
{
  id: string;
  fiatAmount: number;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";
  referenceNumber: string;
  // ... other deposit fields
}
```

---

### 2. GET /transactions/fiat/deposits
**Description:** Get user deposit transactions  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  status?: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  fiatAmount: number;
  status: string;
  referenceNumber: string;
  createdAt: string;
  // ... other deposit fields
}>
```

---

### 3. PATCH /transactions/fiat/deposits/:depositId/cancel
**Description:** Cancel a pending deposit  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  depositId: string;
}
```

**Request Body:**
```typescript
{
  reason?: string;                  // Optional
}
```

**Response:** `200 OK`
```typescript
{
  message: string;
}
```

---

### 4. GET /transactions/fiat/deposits/balance
**Description:** Get user GHS balance  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  availableBalance: number;
  pendingBalance: number;
  totalBalance: number;
}
```

---

### 5. GET /transactions/fiat/deposits/history
**Description:** Get complete GHS transaction history  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  limit?: number;                    // Optional, default varies
  offset?: number;                   // Optional, default 0
  type?: FiatLedgerType;            // Optional enum
  direction?: "CREDIT" | "DEBIT";    // Optional
  status?: FiatLedgerStatus;        // Optional enum
  startDate?: string;                // Optional, ISO date string
  endDate?: string;                  // Optional, ISO date string
}
```

**Response:** `200 OK`
```typescript
{
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    direction: string;
    status: string;
    createdAt: string;
    // ... other transaction fields
  }>;
  total: number;
  limit: number;
  offset: number;
}
```

---

### 6. GET /transactions/fiat/all
**Description:** Get all transaction history (deposits, redemptions, token transactions)  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  limit?: number;                    // Optional, default 20
  offset?: number;                   // Optional, default 0
  type?: "DEPOSIT" | "MINT" | "REDEEM" | "ALL";  // Optional
  status?: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";  // Optional
  startDate?: string;                // Optional, ISO date string
  endDate?: string;                  // Optional, ISO date string
}
```

**Response:** `200 OK`
```typescript
{
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    status: string;
    createdAt: string;
    // ... other transaction fields
  }>;
  total: number;
  limit: number;
  offset: number;
}
```

---

### 7. GET /transactions/fiat/deposits/:fiatAccountId/history
**Description:** Get transaction history for a specific fiat account  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  fiatAccountId: string;
}
```

**Query Parameters:**
```typescript
{
  limit?: number;                    // Optional
  offset?: number;                   // Optional
  type?: "DEPOSIT" | "WITHDRAWAL";  // Optional
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  type: string;
  amount: number;
  status: string;
  createdAt: string;
  // ... other transaction fields
}>
```

---

### 8. GET /transactions/fiat/stats
**Description:** Get transaction statistics  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Statistics object
  // Structure depends on FiatTransactionService.getAllTransactionStats()
}
```

---

### 9. GET /transactions/fiat/deposits/stats
**Description:** Get transaction statistics  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Statistics object
  // Structure depends on FiatTransactionService.getTransactionStats()
}
```

---

### 10. GET /transactions/fiat/deposits/summary
**Description:** Get transaction summary for a period  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  period?: "day" | "week" | "month" | "year";  // Optional, default "month"
}
```

**Response:** `200 OK`
```typescript
{
  // Summary object
  // Structure depends on FiatTransactionService.getTransactionSummary()
}
```

---

## Token Transaction Endpoints

**Base Path:** `/transactions/token`

### 1. POST /transactions/token/mint
**Description:** Mint sGHS tokens  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  fiatAccountId?: string;           // DEPRECATED - not currently used
  walletId: string;                 // Required - verified wallet ID
  chainId: string;                  // Required - numeric string (e.g., "421614")
  amount: string;                   // Required - number string with up to 2 decimals (e.g., "1000" or "1000.50")
  idempotencyKey: string;           // Required - unique key to prevent duplicates (alphanumeric with dashes/underscores, max 100 chars)
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  walletId: string;
  chainId: string;
  amount: number;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";
  txHash?: string;                  // Blockchain transaction hash (when completed)
  // ... other mint transaction fields
}
```

---

### 2. GET /transactions/token/mints
**Description:** Get all mint transactions  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  limit?: number;                    // Optional, default 20
  offset?: number;                   // Optional, default 0
  status?: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";  // Optional
  type?: TransactionType;            // Optional enum
}
```

**Response:** `200 OK`
```typescript
{
  transactions: Array<{
    id: string;
    walletId: string;
    chainId: string;
    amount: number;
    status: string;
    txHash?: string;
    createdAt: string;
    // ... other transaction fields
  }>;
  total: number;
  limit: number;
  offset: number;
}
```

---

### 3. GET /transactions/token/mints/:id
**Description:** Get mint transaction details  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;                       // Transaction ID
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  walletId: string;
  chainId: string;
  amount: number;
  status: string;
  txHash?: string;
  createdAt: string;
  // ... detailed transaction fields
}
```

---

## Redemption Endpoints

**Base Path:** `/transactions/redeem`

### 1. POST /transactions/redeem/initialize
**Description:** Initialize redemption - get preview  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  chainId: string;                  // e.g., "84532"
  cryptoAmount: number;              // Amount of sGHS to redeem
  walletId: string;                 // Wallet ID containing sGHS
  fiatAccountId: string;            // Fiat account to receive GHS
}
```

**Response:** `200 OK`
```typescript
{
  redemptionId: string;
  cryptoAmount: number;
  fiatAmount: number;                // Amount in GHS after fees
  fees: number;
  burnAddress: string;               // Address to send sGHS to
  // ... other preview fields
}
```

---

### 2. POST /transactions/redeem/confirm
**Description:** Confirm redemption - get burn address  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  chainId: string;
  cryptoAmount: number;
  walletId: string;
  fiatAccountId: string;
}
```

**Response:** `200 OK`
```typescript
{
  redemptionId: string;
  burnAddress: string;               // Address to send sGHS tokens to
  cryptoAmount: number;
  fiatAmount: number;
  // ... other confirmation fields
}
```

---

### 3. GET /transactions/redeem/redemptions/:redemptionId/status
**Description:** Check redemption status  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  redemptionId: string;
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED";
  cryptoAmount: number;
  fiatAmount: number;
  txHash?: string;                   // Transaction hash if verified
  // ... other redemption fields
}
```

---

### 4. GET /transactions/redeem/redemptions
**Description:** Get user redemption history  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  status?: RedeemStatus;            // Optional enum
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  status: string;
  cryptoAmount: number;
  fiatAmount: number;
  createdAt: string;
  // ... other redemption fields
}>
```

---

### 5. GET /transactions/redeem/redemptions/pending
**Description:** Get pending redemptions  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  status: "PENDING";
  cryptoAmount: number;
  fiatAmount: number;
  createdAt: string;
  // ... other redemption fields
}>
```

---

### 6. POST /transactions/redeem/redemptions/:redemptionId/verify-transaction
**Description:** Verify transaction hash for redemption  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  redemptionId: string;
}
```

**Request Body:**
```typescript
{
  txHash: string;                   // Transaction hash to verify
}
```

**Response:** `200 OK`
```typescript
{
  verified: boolean;
  message: string;
  // ... verification result
}
```

---

## Payment Account Endpoints

**Base Path:** `/payment-accounts`

### 1. GET /payment-accounts
**Description:** Get active payment accounts  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Query Parameters:**
```typescript
{
  paymentMethod?: PaymentMethod;     // Optional enum filter
}
```

**Response:** `200 OK`
```typescript
Array<{
  id: string;
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  isActive: boolean;
  instructions?: string;
  // ... other payment account fields
}>
```

---

### 2. GET /payment-accounts/:id
**Description:** Get single payment account  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Path Parameters:**
```typescript
{
  id: string;                       // Payment account ID
}
```

**Response:** `200 OK`
```typescript
{
  id: string;
  type: PaymentMethod;
  provider: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  isActive: boolean;
  instructions?: string;
  // ... other payment account fields
}
```

---

## MFA Service Endpoints

**Base Path:** `/api/auth/mfa`

### 1. POST /api/auth/mfa/setup
**Description:** Setup MFA for the current user  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  message: string;                  // "MFA setup initiated. Scan QR code and proceed to the /confirm endpoint."
  qrCodeUrl: string;                // QR code URL for TOTP setup
  secret: string;                   // TOTP secret (show only once)
  backupCodes: string[];            // Array of backup codes (plaintext, show only once)
}
```

---

### 2. POST /api/auth/mfa/confirm
**Description:** Verify TOTP code and complete MFA setup  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  token: string;                    // 6-digit TOTP code from authenticator app
}
```

**Response:** `200 OK`
```typescript
{
  message: string;                  // "Multi-Factor Authentication enabled successfully."
}
```

---

### 3. GET /api/auth/mfa/backup-codes/status
**Description:** Get backup codes status  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  remaining: number;                 // Number of unused backup codes
  total: number;                     // Total backup codes (10)
  message: string;                   // "You have X backup codes remaining."
}
```

---

### 4. POST /api/auth/mfa/backup-codes/regenerate
**Description:** Regenerate backup codes  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  token: string;                    // Current TOTP code (required for security)
}
```

**Response:** `200 OK`
```typescript
{
  message: string;                  // "Backup codes regenerated successfully. Please save them immediately."
  backupCodes: string[];            // Array of new backup codes (plaintext, show only once)
}
```

---

### 5. POST /api/auth/mfa/verify
**Description:** Verify MFA during login (standalone endpoint)  
**Auth Required:** ❌ No  
**Request Body:**
```typescript
{
  staffId: string;                  // User ID
  code: string;                     // TOTP code or backup code
}
```

**Response:** `200 OK`
```typescript
{
  message: string;                  // "MFA verified successfully. Proceed to generate full tokens."
}
```

---

### 6. POST /api/auth/mfa/disable
**Description:** Disable MFA for the current user  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:**
```typescript
{
  token: string;                    // Current TOTP code (required for security)
}
```

**Response:** `200 OK`
```typescript
{
  message: string;                  // "Multi-Factor Authentication has been disabled successfully."
}
```

---

## Limits Endpoints

**Base Path:** `/limits`

### 1. GET /limits
**Description:** Get user's current limits  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Limits object
  // Structure depends on LimitsService.getUserLimits()
}
```

---

## Blockchain Config Endpoints

**Base Path:** `/blockchain-config`

### 1. GET /blockchain-config/active-chains
**Description:** Get active chains for wallets  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  chains: Array<{
    chainId: string;
    name: string;
    // ... other chain config fields
  }>;
}
```

---

### 2. GET /blockchain-config/burn-addresses
**Description:** Get platform burn wallet addresses for redeeming sGHS  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Request Body:** None

**Response:** `200 OK`
```typescript
{
  // Burn addresses object
  // Structure depends on BurnWalletReadService.getBurnWalletAddresses()
}
```

---

## Documents Endpoints

**Base Path:** `/api/documents`

### 1. POST /api/documents/upload-image
**Description:** Upload a document file  
**Auth Required:** ✅ Yes (SessionAuthGuard)  
**Content-Type:** `multipart/form-data`  
**Request Body:**
```typescript
{
  file: File;                       // Image file (Express.Multer.File)
}
```

**Response:** `201 Created`
```typescript
{
  url: string;                     // URL of uploaded document
}
```

---

## Audit Logs Endpoints

**Base Path:** `/api/audit-logs`

### 1. GET /api/audit-logs/user/:userId
**Description:** Get audit logs for a specific user  
**Auth Required:** ✅ Yes (SessionAuthGuard + PermissionsGuard)  
**Permission Required:** `audit_log.read_user`  
**Path Parameters:**
```typescript
{
  userId: string;
}
```

**Response:** `200 OK`
```typescript
Array<AuditLogPayload>  // Structure from audit-log.type.ts
```

---

### 2. GET /api/audit-logs/user/:userId/activity-logs
**Description:** Get activity logs for a specific user  
**Auth Required:** ✅ Yes (SessionAuthGuard + PermissionsGuard)  
**Permission Required:** `activity_log.read_user`  
**Path Parameters:**
```typescript
{
  userId: string;
}
```

**Response:** `200 OK`
```typescript
Array<ActivityLogPayload>  // Structure from audit-log.type.ts
```

---

## App Endpoints

**Base Path:** `/`

### 1. GET /
**Description:** Health check / hello endpoint  
**Auth Required:** ❌ No  
**Request Body:** None

**Response:** `200 OK`
```typescript
string  // "Hello World!" or similar
```

---

## Authentication Methods

### Session-Based Auth
Most endpoints use session-based authentication via cookies:
- Cookie: `_sghs_userId` (session ID)
- Guard: `SessionAuthGuard`
- Header: `Authorization: Bearer <token>` (for some endpoints)

### MFA Flow
1. Login → Returns `mfaToken` if MFA enabled
2. Verify MFA → `POST /auth/verify-mfa` with `mfaToken` and `mfaCode`
3. Session cookie set → `_sghs_userId`

---

## Common Enums

### FiatAccountType
```typescript
"BANK" | "MOBILE_MONEY"
```

### PaymentMethod
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

### TransactionStatus
```typescript
"PENDING" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED"
```

### TransactionType
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

### KycStatus
```typescript
"NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "FAILED"
```

### AccountType
```typescript
"STANDARD" | "BUSINESS"
```

### DocumentType
```typescript
"PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE"
```

### BusinessType
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

### FiatLedgerType
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

### FiatLedgerStatus
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

### RedeemStatus
```typescript
// From Prisma enum
// Check Prisma schema for full list
```

---

## Error Responses

All endpoints may return standard HTTP error responses:

- `400 Bad Request` - Validation failed or invalid input
- `401 Unauthorized` - Authentication required or invalid
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (e.g., duplicate email)
- `413 Payload Too Large` - File exceeds size limit
- `500 Internal Server Error` - Server error

Error response format:
```typescript
{
  statusCode: number;
  message: string | string[];
  error?: string;
}
```

---

## Notes

1. **File Uploads**: Endpoints accepting files use `multipart/form-data` content type
2. **Date Formats**: All dates should be ISO 8601 strings (YYYY-MM-DD or full ISO datetime)
3. **Amounts**: Token amounts are strings to preserve precision, fiat amounts are numbers
4. **Idempotency**: Mint endpoint requires `idempotencyKey` to prevent duplicate transactions
5. **Chain IDs**: Must be numeric strings (e.g., "421614" not 421614)
6. **Wallet Addresses**: Must be valid Ethereum addresses (checksummed)
7. **Pagination**: List endpoints support `limit` and `offset` query parameters
8. **Filtering**: Many list endpoints support filtering by status, type, date range, etc.

---

## Base URL

All endpoints are relative to:
```
http://localhost:40003/api
```

Or configured via `NEXT_PUBLIC_API_URL` environment variable.

---

**Last Updated:** 2025-01-13  
**Version:** 1.0.0

