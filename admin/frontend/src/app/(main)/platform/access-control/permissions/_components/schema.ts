import { z } from "zod";

export const permissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  resource: z.string(),
  action: z.string(),
  category: z.string(),
  status: z.enum(["active", "inactive", "deprecated"]),
  riskLevel: z.enum(["low", "medium", "high", "critical"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.string(),
  lastModified: z.string(),
  assignedRoles: z.array(z.string()),
  usageCount: z.number(),
  lastUsed: z.string().nullable(),
});
