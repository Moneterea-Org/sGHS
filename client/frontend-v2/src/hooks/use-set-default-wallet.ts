// hooks/use-set-default-wallet.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { walletsApi } from "@/lib/api/wallets";
import { walletsQueryKeys } from "./use-wallets";
import { ErrorHandler } from "@/lib/errors/handler";

export function useSetDefaultWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => walletsApi.setDefault(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: walletsQueryKeys.lists() });
      toast.success("Default Wallet Updated", {
        description: data.message || "Default wallet has been updated successfully.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Set Default Wallet", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "set_default_wallet" });
    },
  });
}

