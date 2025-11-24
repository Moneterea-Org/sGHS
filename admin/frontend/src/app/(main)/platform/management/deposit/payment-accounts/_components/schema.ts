import { z } from "zod";

export const paymentAccountSchema = z.object({
  id: z.string(),
  type: z.enum(["BANK_TRANSFER", "MOBILE_MONEY"]),
  provider: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  currency: z.string().default("GHS"),
  instructions: z.string().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createPaymentAccountSchema = z.object({
  type: z.enum(["BANK_TRANSFER", "MOBILE_MONEY"], {
    required_error: "Payment type is required",
  }),
  provider: z.string().min(2, "Provider name must be at least 2 characters"),
  accountName: z.string().min(2, "Account name must be at least 2 characters"),
  accountNumber: z.string().min(5, "Account number must be at least 5 characters"),
  currency: z.string().default("GHS"),
  instructions: z.string().optional(),
});

export type PaymentAccount = z.infer<typeof paymentAccountSchema>;
export type CreatePaymentAccount = z.infer<typeof createPaymentAccountSchema>;
