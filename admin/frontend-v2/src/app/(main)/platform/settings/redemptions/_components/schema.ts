import { z } from "zod";
import type { FeeStructure } from "@/lib/api/fee-structures";

export const feeStructureSchema = z.object({
  id: z.string(),
  version: z.string(),
  processingFeeRate: z.number(),
  minimumFee: z.number(),
  maximumFee: z.number(),
  isActive: z.boolean(),
  effectiveFrom: z.string(),
  effectiveUntil: z.string().nullable().optional(),
  createdBy: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  notes: z.string().nullable().optional(),
}) satisfies z.ZodType<FeeStructure>;
