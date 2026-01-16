// hooks/use-resend-fiat-account-verification.ts
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";
import { ErrorHandler } from "@/lib/errors/handler";

export function useResendFiatAccountVerification() {
  return useMutation({
    mutationFn: (fiatAccountId: string) => fiatAccountsApi.resendVerification(fiatAccountId),
    onSuccess: () => {
      toast.success("Verification Code Sent", {
        description: "A new verification code has been sent to your email.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Resend Code", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "resend_fiat_account_verification" });
    },
  });
}
