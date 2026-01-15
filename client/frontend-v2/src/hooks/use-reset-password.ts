// hooks/use-reset-password.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi, type ResetPasswordRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";

export function useResetPassword() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: ResetPasswordRequest) => {
      const response = await authApi.resetPassword(data);
      return response;
    },
    onSuccess: () => {
      toast.success("Password reset successfully", {
        description: "You can now login with your new password.",
      });
      // Small delay before redirect
      setTimeout(() => {
        router.push("/auth/login");
      }, 2000);
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "reset_password" });
    },
  });
}

