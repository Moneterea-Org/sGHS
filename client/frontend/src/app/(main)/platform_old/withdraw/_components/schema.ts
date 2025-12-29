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

// Withdrawal method enum
export const WithdrawalMethod = z.enum([
  "bank_transfer",
  "mobile_money",
  "cash_pickup",
]);
export type WithdrawalMethod = z.infer<typeof WithdrawalMethod>;

// Bank schema
export const BankSchema = z.object({
  name: z.string(),
  code: z.string(),
  isActive: z.boolean(),
  logo: z.string().nullable(),
});

export type Bank = z.infer<typeof BankSchema>;

// Mobile money provider schema
export const MobileMoneyProviderSchema = z.object({
  name: z.string(),
  code: z.string(),
  isActive: z.boolean(),
  logo: z.string().nullable(),
});

export type MobileMoneyProvider = z.infer<typeof MobileMoneyProviderSchema>;

// Cash pickup location schema
export const CashLocationSchema = z.object({
  name: z.string(),
  address: z.string(),
  isActive: z.boolean(),
  hours: z.string(),
});

export type CashLocation = z.infer<typeof CashLocationSchema>;

// Withdrawal method schema
export const WithdrawalMethodSchema = z.object({
  id: WithdrawalMethod,
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  isActive: z.boolean(),
  minAmount: z.number().min(0),
  maxAmount: z.number().min(0),
  fee: z.number().min(0),
  processingTime: z.string(),
  kycRequired: z.boolean(),
  banks: z.array(BankSchema).optional(),
  providers: z.array(MobileMoneyProviderSchema).optional(),
  locations: z.array(CashLocationSchema).optional(),
});

export type WithdrawalMethodType = z.infer<typeof WithdrawalMethodSchema>;

// Withdrawal transaction schema
export const WithdrawalSchema = z.object({
  id: z.string(),
  method: WithdrawalMethod,
  provider: z.string(),
  amount: z.number().positive("Amount must be positive"),
  currency: Currency,
  status: TransactionStatus,
  timestamp: z.string().datetime(),
  reference: z.string(),
  ghsReceived: z.number().min(0),
  fee: z.number().min(0),
  type: TransactionType,
});

export type Withdrawal = z.infer<typeof WithdrawalSchema>;

// User info schema
export const UserInfoSchema = z.object({
  kycStatus: KYCStatus,
  dailyLimit: z.number().min(0),
  remainingDailyLimit: z.number().min(0),
  monthlyLimit: z.number().min(0),
  remainingMonthlyLimit: z.number().min(0),
  tier: VerificationTier,
  verificationLevel: z.string(),
  sghsBalance: z.number().min(0),
});

export type UserInfo = z.infer<typeof UserInfoSchema>;

// Compliance info schema
export const ComplianceInfoSchema = z.object({
  amlRequired: z.boolean(),
  kycRequired: z.boolean(),
  sourceOfFundsRequired: z.boolean(),
  maxDailyWithdrawal: z.number().min(0),
  maxMonthlyWithdrawal: z.number().min(0),
  reportingThreshold: z.number().min(0),
  coolingPeriod: z.number().min(0),
});

export type ComplianceInfo = z.infer<typeof ComplianceInfoSchema>;

// Withdrawal form schema
export const WithdrawalFormSchema = z.object({
  method: WithdrawalMethod,
  provider: z.string().min(1, "Provider is required"),
  amount: z.number().positive("Amount must be positive"),
  currency: Currency.default("sGHS"),
  sourceOfFunds: z.string().optional(),
  purpose: z.string().optional(),
  bankAccount: z.string().optional(),
  mobileNumber: z.string().optional(),
  location: z.string().optional(),
});

export type WithdrawalFormData = z.infer<typeof WithdrawalFormSchema>;

// Withdrawals data schema (main data structure)
export const WithdrawalsDataSchema = z.object({
  withdrawalMethods: z.array(WithdrawalMethodSchema),
  recentWithdrawals: z.array(WithdrawalSchema),
  userInfo: UserInfoSchema,
  complianceInfo: ComplianceInfoSchema,
});

export type WithdrawalsData = z.infer<typeof WithdrawalsDataSchema>;
