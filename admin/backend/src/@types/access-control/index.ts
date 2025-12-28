import { Staff } from '../../../prisma/generated';

export interface RoleOnPermissionModel {
  roleId: string;
  permissionId: string;
  assignedAt: Date;

  role?: RoleModel;
  permission?: PermissionModel;
}

export interface RoleModel {
  id: string;
  name: string;
  description: string | null;
  type: string; // e.g., "System", "Custom"
  status: string; // e.g., "Active", "Pending"

  createdAt: Date;
  updatedAt: Date;

  // Relations (Prisma collections)
  permissions?: RoleOnPermissionModel[];
  staff?: Staff[];
}

export interface PermissionModel {
  id: string;
  name: string;
  value: string; // Machine-readable key
  resource: string;
  action: string;
  category: string;
  riskLevel: string; // e.g., "Low", "Medium", "High"
  status: string; // e.g., "Active", "Critical", "Deprecated"

  createdAt: Date;
  updatedAt: Date;

  // Relations (Prisma collection)
  roles?: RoleOnPermissionModel[];
}

export type RoleWithRelations = RoleModel & {
  staff: { id: string }[];
  permissions: { permissionId: string }[];
};

export type PermissionWithRelations = PermissionModel & {
  roles?: { roleId: string }[];
};

export type RoleWithDetailedPermissions = RoleModel & {
  staff: { id: string }[];
  permissions: { permission: PermissionModel }[];
};
