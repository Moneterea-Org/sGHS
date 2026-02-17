// Audit change types for role management system
export interface AuditChange {
  field: string;
  oldValue: string | number | boolean | string[] | null;
  newValue: string | number | boolean | string[] | null;
}

export interface PermissionChange extends AuditChange {
  field: "permissions";
  oldValue: string[];
  newValue: string[];
}

export interface RolePropertyChange extends AuditChange {
  field: "name" | "description" | "status" | "isSystemRole";
  oldValue: string | boolean;
  newValue: string | boolean;
}

export interface UserAssignmentChange extends AuditChange {
  field: "assignedUsers";
  oldValue: string[];
  newValue: string[];
}

export type AuditChanges =
  | PermissionChange
  | RolePropertyChange
  | UserAssignmentChange
  | AuditChange;

export interface AuditEntry {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  performedBy: string;
  changes: AuditChanges[];
}
