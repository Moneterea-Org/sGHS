"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { emailSettingsApi, type EmailSettingsResponse, type UpdateEmailSettingsRequest } from "@/lib/api/email-settings";

export const emailSettingsQueryKeys = {
  all: ["email-settings"] as const,
  detail: () => [...emailSettingsQueryKeys.all, "detail"] as const,
};

export function useEmailSettings() {
  return useQuery<EmailSettingsResponse>({
    queryKey: emailSettingsQueryKeys.detail(),
    queryFn: () => emailSettingsApi.get(),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 60 seconds
  });
}

export function useUpdateEmailSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateEmailSettingsRequest) => emailSettingsApi.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailSettingsQueryKeys.all });
    },
  });
}

