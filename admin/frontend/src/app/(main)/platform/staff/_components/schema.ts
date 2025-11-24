import { z } from "zod";

export const staffSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  role: z.enum(["admin", "manager", "operator", "analyst"]),
  department: z.enum([
    "operations",
    "compliance",
    "finance",
    "technology",
    "customer_support",
  ]),
  status: z.enum(["active", "inactive", "suspended", "pending_approval"]),
  permissions: z.array(
    z.enum([
      "user_management",
      "transaction_monitoring",
      "compliance_review",
      "financial_operations",
      "system_configuration",
      "audit_logs",
      "customer_support",
    ]),
  ),
  lastLogin: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  createdBy: z.string(),
});

export type Staff = z.infer<typeof staffSchema>;
