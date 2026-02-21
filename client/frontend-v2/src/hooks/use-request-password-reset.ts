// hooks/use-request-password-reset.ts
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi, type RequestPasswordResetRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: async (data: RequestPasswordResetRequest) => {
      const response = await authApi.requestPasswordReset(data);
      return response;
    },
    onSuccess: () => {
      toast.success("Password reset email sent", {
        description: "If an account exists with this email, a password reset link has been sent.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "request_password_reset" });
    },
  });
}

