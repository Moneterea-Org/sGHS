import { z } from "zod";

// Schema for amount step only
export const mintAmountSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be greater than 0")
    .min(0.01, "Minimum mint amount is 0.01 GHS"),
});

// Full schema for final submission
export const mintFormSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be greater than 0")
    .min(0.01, "Minimum mint amount is 0.01 GHS"),
  chainId: z.string().min(1, "Please select a blockchain"),
  walletId: z.string().min(1, "Wallet is required"),
  walletAddress: z.string().optional(), // For display purposes
  walletLabel: z.string().optional(), // For wallet linking
  fiatAccountId: z.string().optional(), // Will be fetched automatically
});

export type MintFormData = z.infer<typeof mintFormSchema>;

