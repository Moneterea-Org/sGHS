"use client";

import { useQuery } from "@tanstack/react-query";

import { rolesApi, type RoleSummary } from "@/lib/api/roles";

export const rolesQueryKeys = {
  all: ["roles"] as const,
  list: () => [...rolesQueryKeys.all, "list"] as const,
};

export function useRolesList(options?: { enabled?: boolean }) {
  return useQuery<RoleSummary[]>({
    queryKey: rolesQueryKeys.list(),
    queryFn: () => rolesApi.getAll(),
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
  });
}
