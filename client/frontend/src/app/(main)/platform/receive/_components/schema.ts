import { z } from "zod";

// Transaction status enum
export const TransactionStatus = z.enum([
  "pending",
  "completed",
  "failed",
  "cancelled",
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

// Receipt schema
export const ReceiptSchema = z.object({
  id: z.string(),
  sender: z.string().min(42, "Invalid wallet address"),
  senderName: z.string().min(1, "Sender name is required"),
  amount: z.number().positive("Amount must be positive"),
  currency: Currency,
  status: TransactionStatus,
  timestamp: z.string().datetime(),
  memo: z.string().optional(),
  type: TransactionType,
});

export type Receipt = z.infer<typeof ReceiptSchema>;

// Wallet info schema
export const WalletInfoSchema = z.object({
  address: z.string().min(42, "Invalid wallet address"),
  balance: z.number().min(0),
  currency: Currency,
  network: z.string(),
  qrCodeData: z.string(),
  isConnected: z.boolean(),
  lastActivity: z.string().datetime(),
});

export type WalletInfo = z.infer<typeof WalletInfoSchema>;

// Network schema
export const NetworkSchema = z.object({
  name: z.string(),
  symbol: z.string(),
  isActive: z.boolean(),
  fee: z.number().min(0),
});

export type Network = z.infer<typeof NetworkSchema>;

// Receive data schema (main data structure)
export const ReceiveDataSchema = z.object({
  walletInfo: WalletInfoSchema,
  recentReceipts: z.array(ReceiptSchema),
  supportedNetworks: z.array(NetworkSchema),
});

export type ReceiveData = z.infer<typeof ReceiveDataSchema>;
