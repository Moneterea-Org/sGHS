import { z } from "zod";

// Permission schema
export const permissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  resource: z.enum([
    "users",
    "roles",
    "permissions",
    "transactions",
    "clients",
    "audit_logs",
    "compliance",
    "reports",
    "settings",
  ]),
  action: z.enum([
    "create",
    "read",
    "update",
    "delete",
    "approve",
    "reject",
    "export",
    "import",
  ]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// Role schema
export const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  permissions: z.array(z.string()), // Array of permission IDs
  isSystemRole: z.boolean(),
  userCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.string(),
});

// User role assignment schema
export const userRoleSchema = z.object({
  id: z.string(),
  userId: z.string(),
  roleId: z.string(),
  assignedBy: z.string(),
  assignedAt: z.string(),
  expiresAt: z.string().optional(),
  isActive: z.boolean(),
});

// Main access control schema for the table
export const accessControlSchema = z.object({
  id: z.string(),
  type: z.enum(["role", "permission", "user_assignment"]),
  name: z.string(),
  description: z.string(),
  status: z.enum(["active", "inactive", "pending", "expired"]),
  resource: z.string(),
  action: z.string(),
  assignedTo: z.string(),
  permissions: z.number(),
  lastModified: z.string(),
  createdBy: z.string(),
});

export type Permission = z.infer<typeof permissionSchema>;
export type Role = z.infer<typeof roleSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
export type AccessControl = z.infer<typeof accessControlSchema>;
