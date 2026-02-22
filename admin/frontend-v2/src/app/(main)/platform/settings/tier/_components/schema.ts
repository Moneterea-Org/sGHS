import { z } from "zod";
import type { TierLimit } from "@/lib/api/tier-limits";

export const tierLimitSchema = z.object({
  id: z.string(),
  tier: z.enum(["TIER_1", "TIER_2", "TIER_3", "TIER_4", "TIER_5", "TIER_6", "TIER_7", "TIER_8", "TIER_9", "TIER_10"]),
  minimumDeposit: z.union([z.number(), z.string()]),
  singleMint: z.union([z.number(), z.string()]),
  dailyMint: z.union([z.number(), z.string()]),
  monthlyMint: z.union([z.number(), z.string()]),
  singleRedemption: z.union([z.number(), z.string()]),
  dailyRedemption: z.union([z.number(), z.string()]),
  monthlyRedemption: z.union([z.number(), z.string()]),
  isActive: z.boolean().optional(),
}) satisfies z.ZodType<TierLimit>;
