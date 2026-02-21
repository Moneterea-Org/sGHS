import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  fiatAccountsApi,
  type UpdateFiatAccountRequest,
} from "@/lib/api/fiat-accounts";
import { fiatAccountsQueryKeys } from "./use-fiat-accounts";
import { ErrorHandler } from "@/lib/errors/handler";

export function useUpdateFiatAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateFiatAccountRequest }) =>
      fiatAccountsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: fiatAccountsQueryKeys.all });
      const disabled = variables.data.isActive === false;
      toast.success(disabled ? "Account Disabled" : "Account Enabled", {
        description: disabled
          ? "The account has been disabled."
          : "The account has been enabled.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Update Failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "update_fiat_account" });
    },
  });
}
