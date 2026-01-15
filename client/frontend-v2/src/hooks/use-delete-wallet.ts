// hooks/use-delete-wallet.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { walletsApi } from "@/lib/api/wallets";
import { walletsQueryKeys } from "./use-wallets";
import { ErrorHandler } from "@/lib/errors/handler";

export function useDeleteWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => walletsApi.delete(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: walletsQueryKeys.lists() });
      toast.success("Wallet Deleted", {
        description: data.message || "Wallet has been deleted successfully.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Delete Wallet", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "delete_wallet" });
    },
  });
}

