// Centralized query keys for access control
export const accessControlQueryKeys = {
  all: ["access-control"] as const,
  permissions: () => [...accessControlQueryKeys.all, "permissions"] as const,
  permissionsList: () =>
    [...accessControlQueryKeys.permissions(), "list"] as const,
  permissionDetail: (id: string) =>
    [...accessControlQueryKeys.permissions(), id] as const,
  roles: () => [...accessControlQueryKeys.all, "roles"] as const,
  rolesList: () => [...accessControlQueryKeys.roles(), "list"] as const,
  roleDetail: (id: string) => [...accessControlQueryKeys.roles(), id] as const,
};