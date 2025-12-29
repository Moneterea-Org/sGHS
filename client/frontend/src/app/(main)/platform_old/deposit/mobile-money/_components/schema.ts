import { z } from "zod";

// Transaction status enum
export const TransactionStatus = z.enum([
  "pending",
  "completed",
  "failed",
  "cancelled",
  "processing",
]);
export type TransactionStatus = z.infer<typeof TransactionStatus>;

// Transaction type enum
export const TransactionType = z.enum([
  "send",
  "receive",
  "swap",
  "deposit",
  "withdrawal",
]);
export type TransactionType = z.infer<typeof TransactionType>;

// Currency enum
export const Currency = z.enum([
  "GHS",
  "sGHS",
  "USD",
  "EUR",
  "GBP",
  "BTC",
  "ETH",
]);
export type Currency = z.infer<typeof Currency>;

// KYC status enum
export const KYCStatus = z.enum([
  "unverified",
  "pending",
  "verified",
  "rejected",
]);
export type KYCStatus = z.infer<typeof KYCStatus>;

// Verification tier enum
export const VerificationTier = z.enum([
  "bronze",
  "silver",
  "gold",
  "platinum",
]);
export type VerificationTier = z.infer<typeof VerificationTier>;

// Deposit method enum
export const DepositMethod = z.enum([
  "BANK_TRANSFER",
  "MOBILE_MONEY",
  "CASH_DEPOSIT",
]);
export type DepositMethod = z.infer<typeof DepositMethod>;

// Payment account from API schema
export const PaymentAccountSchema = z.object({
  id: z.string(),
  type: z.string(), // "BANK" or "MOMO"
  provider: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  currency: z.string(),
  instructions: z.string().optional(),
});

export type PaymentAccount = z.infer<typeof PaymentAccountSchema>;

// Fiat account from API schema (user's bank accounts)
export const FiatAccountSchema = z.object({
  id: z.string(),
  type: z.string(), // "BANK" or "MOMO"
  accountName: z.string(),
  accountNumber: z.string(), // Masked account number
  accountNumberFull: z.string(), // Full account number
  provider: z.string(),
  currency: z.string(),
  balance: z.string(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  isVerified: z.boolean(),
  isFrozen: z.boolean(),
  label: z.string(),
  description: z.string().optional().nullable(),
  verifiedAt: z.string().nullable(),
  createdAt: z.string(),
  lastTransactionAt: z.string().nullable(),
});

export type FiatAccount = z.infer<typeof FiatAccountSchema>;

// Deposit initiate request schema
export const DepositInitiateSchema = z.object({
  fiatAmount: z.number().positive(),
  fiatAccountId: z.string(),
  paymentMethod: DepositMethod,
  paymentAccountId: z.string(),
  referenceNumber: z.string().min(1, "Reference number is required"),
});

export type DepositInitiateRequest = z.infer<typeof DepositInitiateSchema>;

// Platform bank account schema (for backward compatibility with existing components)
export const PlatformAccountSchema = z.object({
  bankName: z.string(),
  bankCode: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  branchCode: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type PlatformAccount = z.infer<typeof PlatformAccountSchema>;

// Mobile money platform account schema
export const MobileMoneyPlatformAccountSchema = z.object({
  providerName: z.string(),
  providerCode: z.string(),
  accountName: z.string(),
  phoneNumber: z.string(),
  // isActive: z.boolean(),
});

export type MobileMoneyPlatformAccount = z.infer<
  typeof MobileMoneyPlatformAccountSchema
>;

// Cash deposit location schema
export const CashLocationSchema = z.object({
  locationName: z.string(),
  locationCode: z.string(),
  address: z.string(),
  contactNumber: z.string(),
  isActive: z.boolean(),
  hours: z.string(),
});

export type CashLocation = z.infer<typeof CashLocationSchema>;

// Deposit method schema
export const DepositMethodSchema = z.object({
  id: DepositMethod,
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  isActive: z.boolean(),
  minAmount: z.number().min(0),
  maxAmount: z.number().min(0),
  fee: z.number().min(0),
  processingTime: z.string(),
  kycRequired: z.boolean(),
  platformAccounts: z
    .union([
      z.array(PlatformAccountSchema),
      z.array(MobileMoneyPlatformAccountSchema),
      z.array(CashLocationSchema),
    ])
    .optional(),
});

export type DepositMethodType = z.infer<typeof DepositMethodSchema>;

// Deposit transaction schema
export const DepositSchema = z.object({
  id: z.string(),
  method: DepositMethod,
  provider: z.string(),
  amount: z.number().positive("Amount must be positive"),
  currency: Currency,
  status: TransactionStatus,
  timestamp: z.string().datetime(),
  reference: z.string(),
  sghsReceived: z.number().min(0),
  fee: z.number().min(0),
  type: TransactionType,
});

export type Deposit = z.infer<typeof DepositSchema>;

// User info schema
export const UserInfoSchema = z.object({
  kycStatus: KYCStatus,
  dailyLimit: z.number().min(0),
  remainingDailyLimit: z.number().min(0),
  monthlyLimit: z.number().min(0),
  remainingMonthlyLimit: z.number().min(0),
  tier: VerificationTier,
  verificationLevel: z.string(),
});

export type UserInfo = z.infer<typeof UserInfoSchema>;

// Compliance info schema
export const ComplianceInfoSchema = z.object({
  amlRequired: z.boolean(),
  kycRequired: z.boolean(),
  sourceOfFundsRequired: z.boolean(),
  maxDailyDeposit: z.number().min(0),
  maxMonthlyDeposit: z.number().min(0),
  reportingThreshold: z.number().min(0),
});

export type ComplianceInfo = z.infer<typeof ComplianceInfoSchema>;

// Deposit form schema
export const DepositFormSchema = z.object({
  method: DepositMethod,
  provider: z.string().min(1, "Provider is required"),
  amount: z.number().positive("Amount must be positive"),
  currency: Currency.default("GHS"),
  sourceOfFunds: z.string().optional(),
  purpose: z.string().optional(),
  referenceNumber: z.string().min(1, "Reference number is required"),
});

export type DepositFormData = z.infer<typeof DepositFormSchema>;

// Deposits data schema (main data structure)
export const DepositsDataSchema = z.object({
  depositMethods: z.array(DepositMethodSchema),
  recentDeposits: z.array(DepositSchema),
  userInfo: UserInfoSchema,
  complianceInfo: ComplianceInfoSchema,
});

export type DepositsData = z.infer<typeof DepositsDataSchema>;

// Fiat Account Creation Schema (for adding accounts)
export const FiatAccountTypeSchema = z.enum(["BANK", "MOMO"]);
export const LabelSchema = z.enum(["Business", "Standard"]);

// Base schema without conditional validation
const baseCreateFiatAccountSchema = z.object({
  type: FiatAccountTypeSchema,
  provider: z.string().min(1, "Provider is required"),
  accountName: z.string().min(1, "Account name is required"),
  accountNumber: z.string().min(1, "Account number is required"),
  currency: Currency.default("GHS"),
  label: LabelSchema,
  description: z.string().optional(),
});

// Create schema with conditional validation for phone numbers
export const CreateFiatAccountSchema = baseCreateFiatAccountSchema.refine(
  (data) => {
    if (data.type === "MOMO") {
      // Clean account number (remove spaces/dashes)
      const accountNumber = data.accountNumber.replace(/\s|-/g, "");
      // Validate Ghana mobile number: 10 digits starting with 0, or with +233 prefix
      const isValid =
        /^0\d{9}$/.test(accountNumber) || /^\+?233\d{9}$/.test(accountNumber);
      return isValid;
    }
    return true;
  },
  {
    message:
      "Invalid mobile money number. Must be 10 digits starting with 0 (e.g., 0241234567) or include country code (+233)",
    path: ["accountNumber"],
  }
);

export type CreateFiatAccountFormData = z.infer<typeof CreateFiatAccountSchema>;

// Mobile Money providers in Ghana (display names)
export const MOBILE_MONEY_PROVIDERS = [
  "MTN Mobile Money",
  "Vodafone Cash",
  "Telecel Cash",
  "AirtelTigo Money",
] as const;

// Map display names to backend provider codes
export const MOBILE_MONEY_PROVIDER_MAP: Record<string, string> = {
  "MTN Mobile Money": "MTN",
  "Vodafone Cash": "Vodafone",
  "Telecel Cash": "Telecel",
  "AirtelTigo Money": "AirtelTigo",
};