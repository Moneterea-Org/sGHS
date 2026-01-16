// hooks/use-verify-redemption.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { redeemsApi } from "@/lib/api/redeems";
import { ErrorHandler } from "@/lib/errors/handler";

export function useVerifyRedemption(redemptionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (txHash: string) => redeemsApi.verifyTransaction(redemptionId, txHash),
    onSuccess: (data) => {
      toast.success("Transaction hash submitted successfully", {
        description: "The system will verify it shortly and update your redemption status.",
      });
      // Invalidate redemption queries to refresh status
      queryClient.invalidateQueries({ queryKey: ["redemptions"] });
      queryClient.invalidateQueries({ queryKey: ["redemption-status", redemptionId] });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "verify_redemption_transaction" });
    },
  });
}

