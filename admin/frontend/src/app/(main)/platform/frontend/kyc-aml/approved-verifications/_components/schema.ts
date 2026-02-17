import { z } from "zod";

export const approvedVerificationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  type: z.enum(["INDIVIDUAL", "BUSINESS"]),
  name: z.string(), // Full name for individual, business name for business
  email: z.string().email(),
  phone: z.string().optional(),
  status: z.enum(["PENDING", "IN_PROGRESS", "VERIFIED", "REJECTED"]),
  progress: z.number().min(0).max(100), // Overall progress percentage
  submittedAt: z.string().datetime(),
  reviewedAt: z.string().datetime().optional(),
  reviewedBy: z.string().optional(),
  rejectionReason: z.string().optional(),
  // Individual-specific fields
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  idType: z.string().optional(),
  idNumber: z.string().optional(),
  // Business-specific fields
  businessName: z.string().optional(),
  businessRegistrationNumber: z.string().optional(),
  businessType: z.string().optional(),
  // Risk and compliance
  riskScore: z.string().optional(),
  riskRating: z.enum(["LOW", "MEDIUM", "HIGH", "VERY_HIGH"]).optional(),
  // Priority (for sorting/filtering)
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
});

export type ApprovedVerification = z.infer<typeof approvedVerificationSchema>;

