import { z } from "zod";

export const clientSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  phone: z.string(),
  clientType: z.enum([
    "standard",
    "individual",
    "business",
    "financial_institution",
    "merchant",
    "government",
  ]),
  verificationStatus: z.enum(["pending", "verified", "rejected", "suspended", "unverified"]),
  kycLevel: z.enum(["TIER_1", "TIER_2", "TIER_3", "basic", "enhanced", "premium"]),
  country: z.string(),
  city: z.string().optional(),
  address: z.string().optional(),
  businessDetails: z
    .object({
      businessName: z.string().optional(),
      registrationNumber: z.string().optional(),
      businessType: z.string().optional(),
      industry: z.string().optional(),
    })
    .optional(),
  tokenDetails: z.object({
    balance: z.string(),
    lastTransaction: z.string().nullable().optional(),
    transactionCount: z.number(),
  }),
  fiatDetails: z.object({
    balance: z.string(),
    lastTransaction: z.string().nullable().optional(),
    transactionCount: z.number(),
  }),
  complianceInfo: z.object({
    amlRiskScore: z.number().min(0).max(100),
    riskLevel: z.enum(["low", "medium", "high", "critical"]),
    lastComplianceCheck: z.string().datetime(),
    flaggedTransactions: z.number(),
  }),
  accountStatus: z.enum([
    "active",
    "inactive",
    "suspended",
    "under_review",
    "pending_activation",
  ]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  lastLogin: z.string().datetime().nullable().optional(),
  createdBy: z.string(),
});

export type Client = z.infer<typeof clientSchema>;
