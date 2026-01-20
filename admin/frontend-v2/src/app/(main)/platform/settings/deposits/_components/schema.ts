import { z } from "zod";
import type { PaymentAccount } from "@/lib/api/payment-accounts";

export const paymentAccountSchema = z.object({
  id: z.string(),
  type: z.enum(["BANK", "MOBILE_MONEY"]),
  provider: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  isActive: z.boolean(),
  currency: z.string(),
  instructions: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type PaymentAccountSchema = z.infer<typeof paymentAccountSchema>;
