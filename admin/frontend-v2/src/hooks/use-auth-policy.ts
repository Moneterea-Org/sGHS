"use client";

import { useQuery } from "@tanstack/react-query";
import { authPolicyApi, type SecurityPolicy, type SecurityPolicyType } from "@/lib/api/auth-policy";

export const authPolicyQueryKeys = {
  all: ["auth-policy"] as const,
  lists: () => [...authPolicyQueryKeys.all, "list"] as const,
  list: () => [...authPolicyQueryKeys.lists()] as const,
  details: () => [...authPolicyQueryKeys.all, "detail"] as const,
  detail: (type: SecurityPolicyType) => [...authPolicyQueryKeys.details(), type] as const,
};

export function useAuthPolicy(
  type: SecurityPolicyType,
  initialData?: SecurityPolicy,
  initialDataUpdatedAt?: number,
) {
  return useQuery<SecurityPolicy>({
    queryKey: authPolicyQueryKeys.detail(type),
    queryFn: () => authPolicyApi.getByType(type),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

