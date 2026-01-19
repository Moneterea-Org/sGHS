"use client";

import { useQuery } from "@tanstack/react-query";

import { permissionsApi, type PermissionSummary } from "@/lib/api/permissions";

export const permissionsQueryKeys = {
  all: ["permissions"] as const,
  list: () => [...permissionsQueryKeys.all, "list"] as const,
  detail: (permissionId: string) => [...permissionsQueryKeys.all, "detail", permissionId] as const,
  usageStats: (permissionId: string) => [...permissionsQueryKeys.all, "usage", permissionId] as const,
};

export function usePermissionsList(options?: { enabled?: boolean }) {
  return useQuery<PermissionSummary[]>({
    queryKey: permissionsQueryKeys.list(),
    queryFn: () => permissionsApi.getAll(),
    enabled: options?.enabled ?? true,
    staleTime: 30 * 1000,
  });
}
