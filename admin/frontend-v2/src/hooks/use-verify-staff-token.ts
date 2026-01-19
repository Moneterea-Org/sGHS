"use client";

import { useQuery } from "@tanstack/react-query";

import { authApi, type VerifyStaffTokenResponse } from "@/lib/api/auth";

export function useVerifyStaffToken(
  token: string,
  options?: { enabled?: boolean },
) {
  return useQuery<VerifyStaffTokenResponse>({
    queryKey: ["verify-staff-token", token],
    queryFn: () => authApi.verifyStaffToken(token),
    enabled: options?.enabled ?? true,
    retry: false,
    staleTime: Infinity,
  });
}
