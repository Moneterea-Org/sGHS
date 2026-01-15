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
      toast.success("Redemption confirmed successfully");
      router.push("/platform/redeem/success");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "confirm_redeem" });
    },
  });
}

