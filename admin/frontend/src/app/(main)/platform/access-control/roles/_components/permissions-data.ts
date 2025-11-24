// Mock permissions data - in a real app, this would come from an API
export const availablePermissions = [
  // User permissions
  {
    id: "users:create",
    name: "Create Users",
    resource: "users",
    action: "create",
  },
  { id: "users:read", name: "View Users", resource: "users", action: "read" },
  {
    id: "users:update",
    name: "Update Users",
    resource: "users",
    action: "update",
  },
  {
    id: "users:delete",
    name: "Delete Users",
    resource: "users",
    action: "delete",
  },

  // Role permissions
  {
    id: "roles:create",
    name: "Create Roles",
    resource: "roles",
    action: "create",
  },
  { id: "roles:read", name: "View Roles", resource: "roles", action: "read" },
  {
    id: "roles:update",
    name: "Update Roles",
    resource: "roles",
    action: "update",
  },
  {
    id: "roles:delete",
    name: "Delete Roles",
    resource: "roles",
    action: "delete",
  },

  // Transaction permissions
  {
    id: "transactions:read",
    name: "View Transactions",
    resource: "transactions",
    action: "read",
  },
  {
    id: "transactions:update",
    name: "Update Transactions",
    resource: "transactions",
    action: "update",
  },
  {
    id: "transactions:approve",
    name: "Approve Transactions",
    resource: "transactions",
    action: "approve",
  },
  {
    id: "transactions:export",
    name: "Export Transactions",
    resource: "transactions",
    action: "export",
  },

  // Client permissions
  {
    id: "clients:read",
    name: "View Clients",
    resource: "clients",
    action: "read",
  },
  {
    id: "clients:update",
    name: "Update Clients",
    resource: "clients",
    action: "update",
  },
  {
    id: "clients:approve",
    name: "Approve Clients",
    resource: "clients",
    action: "approve",
  },

  // Compliance permissions
  {
    id: "compliance:read",
    name: "View Compliance",
    resource: "compliance",
    action: "read",
  },
  {
    id: "compliance:update",
    name: "Update Compliance",
    resource: "compliance",
    action: "update",
  },
  {
    id: "compliance:approve",
    name: "Approve Compliance",
    resource: "compliance",
    action: "approve",
  },
  {
    id: "audit_logs:read",
    name: "View Audit Logs",
    resource: "audit_logs",
    action: "read",
  },
  {
    id: "audit_logs:create",
    name: "Create Audit Logs",
    resource: "audit_logs",
    action: "create",
  },
  {
    id: "audit_logs:export",
    name: "Export Audit Logs",
    resource: "audit_logs",
    action: "export",
  },

  // Report permissions
  {
    id: "reports:read",
    name: "View Reports",
    resource: "reports",
    action: "read",
  },
  {
    id: "reports:export",
    name: "Export Reports",
    resource: "reports",
    action: "export",
  },

  // Settings permissions
  {
    id: "settings:read",
    name: "View Settings",
    resource: "settings",
    action: "read",
  },
  {
    id: "settings:update",
    name: "Update Settings",
    resource: "settings",
    action: "update",
  },
];
