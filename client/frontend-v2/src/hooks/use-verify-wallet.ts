// hooks/use-verify-wallet.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { walletsApi } from "@/lib/api/wallets";
import { walletsQueryKeys } from "./use-wallets";
import { ErrorHandler } from "@/lib/errors/handler";

export function useVerifyWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, verificationToken }: { id: string; verificationToken: string }) =>
      walletsApi.verify(id, { verificationToken }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletsQueryKeys.lists() });
      toast.success("Wallet Verified", {
        description: "Your wallet has been verified successfully.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Verification Failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "verify_wallet" });
    },
  });
}

