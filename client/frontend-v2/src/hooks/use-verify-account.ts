// hooks/use-verify-account.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";

export function useVerifyAccount() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (token: string) => {
      const response = await authApi.verifyAccount(token);
      return response;
    },
    onSuccess: (data) => {
      toast.success("Account verified successfully!", {
        description: "Your email has been verified. You can now log in.",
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
      ErrorHandler.logError(apiError, { action: "verify_account" });
    },
  });
}

