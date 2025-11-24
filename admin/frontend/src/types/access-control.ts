export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export interface CreatePermissionDto {
  name: string;
  value: string;
  resource: string;
  action: string;
  description?: string;
  category?: string;
  status?: "Active" | "Inactive" | "Deprecated" | "Pending";
  riskLevel?: "Low" | "Medium" | "High";
  createdBy?: string;
}

export interface UpdatePermissionDto {
  name?: string;
  value?: string;
  resource?: string;
  action?: string;
  description?: string;
  category?: string;
  riskLevel?: "Low" | "Medium" | "High";
  status?: "Active" | "Critical" | "Deprecated";
}

export interface PermissionResponseDto {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  description?: string;
  category?: string;
  riskLevel: "Low" | "Medium" | "High";
  status: "Active" | "Inactive" | "Deprecated" | "Pending";
  createdAt: string;
  updatedAt: string;
  roles?: RoleMinimalDto[];
  assignedRoleCount?: number;
  usageCount?: number;
  lastUsed?: string;
}

export interface AddRoleFormData {
  name: string;
  description: string;
  status: "active" | "inactive" | "pending";
  type: "System" | "Custom";
  permissions: string[];
}

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissionIds?: string[];
  createdBy?: string; // Typically set from auth context
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  status?: "active" | "pending" | "inactive";
  updatedBy?: string; // Typically set from auth context
  updatedAt?: string; // Typically set from auth context
}

export interface UpdateRolePermissionsDto {
  permissionIds: string[];
  updatedBy?: string; // Typically set from auth context
  updatedAt?: string; // Typically set from auth context
}

export interface AssignRoleToStaffDto {
  roleId: string;
}

export interface RoleResponseDto {
  id: string;
  name: string;
  description?: string;
  type: "System" | "Custom";
  status: "Active" | "Pending" | "Inactive";
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  creator?: StaffMinimalDto; // Full creator details
  updatedBy?: string; // Added
  updater?: StaffMinimalDto; // Added - Full updater details
  permissions: PermissionMinimalDto[];
  staff: StaffMinimalDto[];
  count?: {
    staff: number;
    permissions: number;
  };
}

export interface RoleMinimalDto {
  id: string;
  name: string;
  description?: string;
  type: "System" | "Custom";
  status: "Active" | "Pending" | "Inactive";
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string; // Added
}

export interface PermissionMinimalDto {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  description?: string;
  assignedAt?: string;
}

export interface StaffMinimalDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  status: string;
  assignedAt?: string;
  assignedBy?: string;
}

export interface RoleFormData {
  name: string;
  description?: string;
  status: RoleStatus;
  permissions: PermissionMinimalDto[];
}

// Type aliases matching backend
export type RoleType = "System" | "Custom";
export type RoleStatus = "Active" | "Pending" | "Inactive";
export type PermissionRiskLevel = "Low" | "Medium" | "High";
export type PermissionStatus = "Active" | "Critical" | "Deprecated";

export interface RoleFilters {
  search?: string;
  type?: RoleType;
  status?: RoleStatus;
}

export interface PermissionFilters {
  search?: string;
  resource?: string;
  riskLevel?: PermissionRiskLevel;
  status?: PermissionStatus;
}

export interface BulkAssignRoleDto {
  roleId: string;
  staffIds: string[];
}

export interface BulkAssignResult {
  role: {
    id: string;
    name: string;
  };
  results: {
    total: number;
    successful: number;
    failed: number;
    successfulIds: string[];
    failures: Array<{
      staffId: string;
      reason: string;
    }>;
  };
  message: string;
}

export interface StaffMinimalDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  status: string;
  assignedAt?: string;
  assignedBy?: string;
  assignerName?: string;
}

export interface StaffByRoleResponseDto {
  role: {
    id: string;
    name: string;
    description?: string;
    type: string;
  };
  staffCount: number;
  staff: StaffMinimalDto[];
}

export interface StaffWithRoleInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  position: string;
  roleId: string | null; // Nullable if staff has no role
  role: RoleMinimalDto | null; // Nullable if staff has no role
}

export interface BulkAssignStaffDialogProps {
  roleId: string;
  roleName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export interface AccessControlItem {
  id: string;
  name: string;
  type: "Role" | "Permission" | "User Assignment";
  status: "Active" | "Inactive";
  resource?: string;
  actions?: string;
  assignedTo?: string;
  // For roles
  roleType?: "System" | "Custom";
  permissionCount?: number;
  staffCount?: number;
  // For permissions
  riskLevel?: string;
  category?: string;
  usageCount?: number;
  // For user assignments
  staffName?: string;
  roleName?: string;
}