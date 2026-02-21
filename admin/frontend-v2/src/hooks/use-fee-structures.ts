"use client";

import { useQuery } from "@tanstack/react-query";
import { feeStructuresApi, type FeeStructure } from "@/lib/api/fee-structures";

export const feeStructuresQueryKeys = {
  all: ["fee-structures"] as const,
  lists: () => [...feeStructuresQueryKeys.all, "list"] as const,
  list: () => [...feeStructuresQueryKeys.lists()] as const,
  details: () => [...feeStructuresQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...feeStructuresQueryKeys.details(), id] as const,
};

export function useFeeStructures(initialData?: FeeStructure[], initialDataUpdatedAt?: number) {
  return useQuery<FeeStructure[]>({
    queryKey: feeStructuresQueryKeys.list(),
    queryFn: () => feeStructuresApi.getAll(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

