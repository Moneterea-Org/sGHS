import { z } from "zod";

// Schema for amount step only
export const redeemAmountSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be greater than 0")
    .min(0.01, "Minimum redeem amount is 0.01 sGHS"),
});

// Full schema for final submission
export const redeemFormSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be greater than 0")
    .min(0.01, "Minimum redeem amount is 0.01 sGHS"),
  chainId: z.string().min(1, "Please select a blockchain"),
  walletId: z.string().min(1, "Wallet is required"),
  walletAddress: z.string().optional(), // For display purposes
  walletLabel: z.string().optional(), // For wallet linking
  fiatAccountId: z.string().min(1, "Fiat account is required"),
});

export type RedeemFormData = z.infer<typeof redeemFormSchema>;

// Legacy exports for backward compatibility (if needed)
export const mintAmountSchema = redeemAmountSchema;
export const mintFormSchema = redeemFormSchema;
export type MintFormData = RedeemFormData;

