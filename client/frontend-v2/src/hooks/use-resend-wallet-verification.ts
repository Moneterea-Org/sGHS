// hooks/use-resend-wallet-verification.ts
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { walletsApi } from "@/lib/api/wallets";
import { ErrorHandler } from "@/lib/errors/handler";

export function useResendWalletVerification() {
  return useMutation({
    mutationFn: (walletId: string) => walletsApi.resendVerification(walletId),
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
      ErrorHandler.logError(apiError, { action: "resend_wallet_verification" });
    },
  });
}
