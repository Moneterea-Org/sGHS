import { z } from "zod";

export const pendingRedemptionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  walletId: z.string(),
  fiatAccountId: z.string(),
  cryptoAmount: z.string(),
  fiatAmount: z.string(),
  fiatCurrency: z.string(),
  exchangeRate: z.string(),
  processingFee: z.string(),
  totalFee: z.string(),
  redeemMethod: z.enum(["BANK_TRANSFER", "MOBILE_MONEY"]),
  chainId: z.string(),
  userTxHash: z.string(),
  userTxBlockNumber: z.number(),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]),
  receivedAt: z.string().datetime(),
  description: z.string(),
  createdAt: z.string().datetime(),
  user: z.object({
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }),
  wallet: z.object({
    address: z.string(),
  }),
  fiatAccount: z.object({
    type: z.enum(["BANK", "MOBILE_MONEY"]),
    provider: z.string(),
    accountNumber: z.string(),
    accountName: z.string(),
  }),
});

export const rejectRedemptionSchema = z.object({
  reason: z.string().min(5, "Reason must be at least 5 characters"),
});

export const confirmRedemptionSchema = z.object({
  confirmed: z.boolean(),
  notes: z.string().optional(),
});

export type PendingRedemption = z.infer<typeof pendingRedemptionSchema>;
export type RejectRedemption = z.infer<typeof rejectRedemptionSchema>;
export type ConfirmRedemption = z.infer<typeof confirmRedemptionSchema>;
