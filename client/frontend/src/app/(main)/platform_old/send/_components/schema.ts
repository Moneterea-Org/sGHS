import { z } from "zod";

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

// Wallet info schema
export const WalletInfoSchema = z.object({
  balance: z.number().min(0),
  currency: Currency,
  network: z.string(),
  dailyLimit: z.number().min(0),
  remainingDailyLimit: z.number().min(0),
  address: z.string().min(42, "Invalid wallet address"),
});

export type WalletInfo = z.infer<typeof WalletInfoSchema>;

// Send form schema
export const SendFormSchema = z.object({
  recipient: z.string().min(42, "Invalid wallet address"),
  recipientName: z.string().min(1, "Recipient name is required"),
  amount: z
    .number()
    .positive("Amount must be positive")
    .max(50000, "Amount exceeds daily limit"),
  currency: Currency.default("GHS"),
  memo: z.string().optional(),
  networkFee: z.number().min(0).default(0.5),
});

export type SendFormData = z.infer<typeof SendFormSchema>;

// Send data schema (main data structure)
export const SendDataSchema = z.object({
  walletInfo: WalletInfoSchema,
});

export type SendData = z.infer<typeof SendDataSchema>;
