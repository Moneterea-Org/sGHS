import { useQuery } from "@tanstack/react-query";

import api from "@/lib/axios";
import {
  AccessControlItem,
  PermissionResponseDto,
  RoleResponseDto,
} from "@/types/access-control";

import { useAllPermissions } from "./use-permissions";
import { useAllRoles } from "./use-roles";

export interface UserAssignment {
  id: string;
  staffId: string;
  staffName: string;
  staffEmail: string;
  roleId: string;
  roleName: string;
  assignedAt: string;
  assignedBy: string;
  status: "Active" | "Inactive";
}

function transformRoles(roles: any[] | undefined): AccessControlItem[] {
  if (!roles) return [];
  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    type: "Role" as const,
    status: role.status,
    roleType: role.type,
    resource: "All Resources",
    actions: "All Actions",
    assignedTo: role.count?.staff ? `${role.count.staff} staff` : "0 staff",
    permissionCount: role.count?.permissions ?? 0,
    staffCount: role.count?.staff ?? 0,
  }));
}

function transformPermissions(
  permissions: PermissionResponseDto | PermissionResponseDto[] | undefined
): AccessControlItem[] {
  if (!permissions) return [];
  // Handle both array and single object cases
  const permissionArray = Array.isArray(permissions)
    ? permissions
    : ((permissions as any)?.items ?? (permissions ? [permissions] : []));
  return permissionArray.map((permission: any) => ({
    id: permission.id,
    name: permission.name,
    type: "Permission" as const,
    status: permission.status,
    resource: permission.resource,
    actions: permission.action,
    riskLevel: permission.riskLevel,
    category: permission.category,
    usageCount: permission.usageCount,
    assignedTo: "Multiple roles",
  }));
}

function transformUserAssignments(
  assignments: UserAssignment[] | undefined
): AccessControlItem[] {
  if (!assignments) return [];
  return assignments.map((assignment) => ({
    id: assignment.id,
    name: `${assignment.staffName} - ${assignment.roleName}`,
    type: "User Assignment" as const,
    status: assignment.status,
    resource: "All Resources",
    actions: "Read, Update, Approve...",
    assignedTo: assignment.staffName,
    staffName: assignment.staffName,
    roleName: assignment.roleName,
  }));
}

function calculateStats(
  allItems: AccessControlItem[],
  roles: RoleResponseDto[] | undefined,
  permissions: PermissionResponseDto[] | undefined,
  userAssignments: UserAssignment[] | undefined
) {
  return {
    total: allItems.length,
    roles: roles?.length ?? 0,
    permissions: permissions?.length ?? 0,
    userAssignments: userAssignments?.length ?? 0,
    activeRoles: roles?.filter((r) => r.status === "Active").length ?? 0,
    activePermissions:
      permissions?.filter((p) => p.status === "Active").length ?? 0,
    systemRoles: roles?.filter((r) => r.type === "System").length ?? 0,
    customRoles: roles?.filter((r) => r.type === "Custom").length ?? 0,
  };
}

// Fetch all user assignments (staff with roles)
export function useUserAssignments(initialData?: UserAssignment[]) {
  return useQuery({
    queryKey: ["user-assignments"],
    queryFn: async () => {
      const response = await api.get<UserAssignment[]>(
        "/access/user-assignments"
      );
      return response.data;
    },
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 60 * 1000, // Refetch every minute for real-time updates
  });
}

export function useAccessControlOverview(
  initialRoles?: RoleResponseDto[],
  initialPermissions?: PermissionResponseDto[],
  initialUserAssignments?: UserAssignment[]
) {
  const rolesQuery = useAllRoles(initialRoles);
  const permissionsQuery = useAllPermissions(initialPermissions);
  const userAssignmentsQuery = useUserAssignments(initialUserAssignments);

  // Fixed: Use logical OR (||) instead of nullish coalescing (??)
  const isLoading =
    rolesQuery.isLoading ||
    permissionsQuery.isLoading ||
    userAssignmentsQuery.isLoading;

  const isError =
    rolesQuery.isError ||
    permissionsQuery.isError ||
    userAssignmentsQuery.isError;

  // Transform and combine data
  const allItems: AccessControlItem[] = [
    ...transformRoles(rolesQuery.data),
    ...transformPermissions(permissionsQuery.data),
    ...transformUserAssignments(userAssignmentsQuery.data),
  ];

  // Calculate statistics using helper
  const stats = calculateStats(
    allItems,
    rolesQuery.data,
    permissionsQuery.data,
    userAssignmentsQuery.data
  );

  return {
    data: allItems,
    roles: rolesQuery.data ?? [],
    permissions: permissionsQuery.data ?? [],
    userAssignments: userAssignmentsQuery.data ?? [],
    stats,
    isLoading,
    isError,
    refetch: () => {
      void rolesQuery.refetch();
      void permissionsQuery.refetch();
      void userAssignmentsQuery.refetch();
    },
  };
}
