import { z } from "zod";

export const fiatAccountSchema = z.object({
  id: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  type: z.enum(["BANK", "MOMO"]),
  provider: z.string(),
  currency: z.string(),
  isVerified: z.boolean(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  label: z.string().optional(),
  description: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type FiatAccount = z.infer<typeof fiatAccountSchema>;
