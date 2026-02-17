// hooks/use-redeem.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { redeemsApi, type InitializeRedeemRequest, type ConfirmRedeemRequest } from "@/lib/api/redeems";
import { ErrorHandler } from "@/lib/errors/handler";

export function useInitializeRedeem() {
  return useMutation({
    mutationFn: (data: InitializeRedeemRequest) => redeemsApi.initialize(data),
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "initialize_redeem" });
    },
  });
}

export function useConfirmRedeem() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ConfirmRedeemRequest) => redeemsApi.confirm(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["balances"] });
      toast.success("Redemption initiated successfully");
      // Store burn address in sessionStorage for the success page
      if (data.burnAddress) {
        sessionStorage.setItem(
          `redeem_${data.redemptionId}_burnAddress`,
          JSON.stringify(data.burnAddress)
        );
      }
      router.push(`/platform/redeem/success?redemptionId=${data.redemptionId}`);
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "confirm_redeem" });
      if (apiError.statusCode === 0 || apiError.statusCode >= 500) {
        router.push("/platform/redeem/failed");
      }
    },
  });
}
