import { z } from "zod";

export const pendingDepositSchema = z.object({
  id: z.string(),
  fiatAccountId: z.string(),
  userId: z.string(),
  type: z.literal("DEPOSIT"),
  amount: z.string(),
  currency: z.string(),
  paymentMethod: z.enum(["BANK", "MOBILE_MONEY"]).nullable(),
  balanceBefore: z.string(),
  balanceAfter: z.string(),
  reference: z.string(),
  description: z.string(),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "CANCELLED"]),
  metadata: z.object({
    userId: z.string(),
    fiatAmount: z.number(),
    initiatedAt: z.string(),
    fiatAccountId: z.string(),
    paymentMethod: z.enum(["BANK", "MOBILE_MONEY"]),
    paymentAccountId: z.string(),
    userReferenceNumber: z.string().nullable(),
    paymentAccountNumber: z.string(),
    paymentAccountProvider: z.string(),
  }),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
  failedAt: z.string().datetime().nullable(),
  cancelledAt: z.string().datetime().nullable(),
  businessProfileId: z.string().nullable(),
  user: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
  }),
  fiatAccount: z.object({
    accountName: z.string(),
    accountNumber: z.string(),
  }),
});

export const rejectDepositSchema = z.object({
  reason: z.string().min(5, "Reason must be at least 5 characters"),
});

export const approveDepositSchema = z.object({
  actualAmount: z.number().positive().optional(),
  notes: z.string().optional(),
});

export type PendingDeposit = z.infer<typeof pendingDepositSchema>;
export type RejectDeposit = z.infer<typeof rejectDepositSchema>;
export type ApproveDeposit = z.infer<typeof approveDepositSchema>;

