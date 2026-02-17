"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi, normalizeStaffUser, type LoginRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";
import { useAuthStore } from "@/stores/auth-store";

export function useLoginMutation() {
  const { setUser, setError, setMfaTempToken } = useAuthStore();

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const response = await authApi.login(credentials);
      return response;
    },
    onMutate: () => {
      setError(null);
      setMfaTempToken(null);
    },
    onSuccess: async (response) => {
      if ("status" in response && response.status === "MFA_REQUIRED") {
        setMfaTempToken(response.tempToken);
        setError(response.message);
        toast.info("MFA Required", {
          description: response.message,
        });
        return;
      }

      if ("status" in response && response.status === "MFA_SETUP_REQUIRED") {
        setError(response.message);
        toast.error("MFA Setup Required", {
          description: response.message,
        });
        return;
      }

      if ("staff" in response && response.staff) {
        const normalized = normalizeStaffUser(response.staff);
        setUser(normalized);

        const callbackUrl =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("callbackUrl")
            : null;
        const destination =
          callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/platform/dashboard";

        window.location.replace(destination);
      }
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      setError(userMessage);
      ErrorHandler.logError(apiError, { action: "login" });
    },
  });
}
