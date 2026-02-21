import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fiatAccountsApi } from "@/lib/api/fiat-accounts";
import { fiatAccountsQueryKeys } from "./use-fiat-accounts";
import { ErrorHandler } from "@/lib/errors/handler";

export function useSetDefaultFiatAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => fiatAccountsApi.setDefault(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: fiatAccountsQueryKeys.all });
      toast.success("Default Account Updated", {
        description: data.message || "Default account has been updated.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Set Default", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "set_default_fiat_account" });
    },
  });
}
