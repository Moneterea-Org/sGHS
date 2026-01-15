import { z } from "zod";

export const walletSchema = z.object({
  id: z.string(),
  address: z.string(),
  preferredChainId: z.string(),
  blockchain: z.string().optional(),
  isVerified: z.boolean(),
  isActive: z.boolean(),
  isDefault: z.boolean(),
  isFrozen: z.boolean().optional(),
  label: z.string().optional(),
  description: z.string().optional().nullable(),
  verifiedAt: z.string().optional(),
  lastUsedAt: z.string().optional().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
});

export type Wallet = z.infer<typeof walletSchema>;

