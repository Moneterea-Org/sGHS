// hooks/use-verify-fiat-account.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";
import { fiatAccountsQueryKeys } from "./use-fiat-accounts";
import { ErrorHandler } from "@/lib/errors/handler";

export function useVerifyFiatAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, verificationCode }: { id: string; verificationCode: string }) =>
      fiatAccountsApi.verify(id, { verificationCode }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fiatAccountsQueryKeys.lists() });
      toast.success("Account Verified", {
        description: "Your fiat account has been verified successfully.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Verification Failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "verify_fiat_account" });
    },
  });
}

