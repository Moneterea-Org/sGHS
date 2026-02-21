// hooks/use-link-wallet.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { walletsApi, type LinkWalletRequest, type Wallet } from "@/lib/api/wallets";
import { walletsQueryKeys } from "./use-wallets";
import { ErrorHandler } from "@/lib/errors/handler";

export function useLinkWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LinkWalletRequest) => walletsApi.link(data),
    
    onMutate: async (newWallet) => {
      await queryClient.cancelQueries({ queryKey: walletsQueryKeys.lists() });

      const previousQueries = queryClient.getQueriesData<Wallet[]>({
        queryKey: walletsQueryKeys.lists(),
      });

      const optimisticWallet: Wallet = {
        id: `temp-${Date.now()}`,
        address: newWallet.address,
        preferredChainId: newWallet.preferredChainId,
        label: newWallet.label,
        isVerified: false,
        isDefault: false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueriesData<Wallet[]>(
        { queryKey: walletsQueryKeys.lists() },
        (old = []) => [...old, optimisticWallet]
      );

      return { previousQueries };
    },
    
    onSuccess: (data: { message?: string; verificationLink?: string }) => {
      queryClient.invalidateQueries({ 
        queryKey: walletsQueryKeys.lists(),
      });
      toast.success("Wallet Linked", {
        description: data.verificationLink
          ? "Check your email or use the verify link in the dialog below."
          : (data.message || "Your wallet has been linked successfully."),
      });
    },
    
    onError: (error: unknown, _variables, context) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          if (data !== undefined) {
            queryClient.setQueryData(queryKey, data);
          }
        });
      }
      
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Link Wallet", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "link_wallet" });
    },
  });
}

