import { z } from "zod";

// Role schema for RBAC system
export const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  permissions: z.array(z.string()), // Array of permission IDs
  isSystemRole: z.boolean(),
  userCount: z.number(),
  status: z.enum(["Active", "Inactive", "Pending"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.string(),
  lastModified: z.string(),
});

export type Role = z.infer<typeof roleSchema>;
