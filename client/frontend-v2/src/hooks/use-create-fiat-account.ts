// hooks/use-create-fiat-account.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fiatAccountsApi, type CreateFiatAccountRequest, type FiatAccount } from "@/lib/api/fiat-accounts";
import { fiatAccountsQueryKeys } from "./use-fiat-accounts";
import { ErrorHandler } from "@/lib/errors/handler";

export function useCreateFiatAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFiatAccountRequest) => fiatAccountsApi.create(data),
    
    onMutate: async (newAccount) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: fiatAccountsQueryKeys.lists() });

      // Snapshot previous values for rollback
      const previousQueries = queryClient.getQueriesData<FiatAccount[]>({
        queryKey: fiatAccountsQueryKeys.lists(),
      });

      // Create optimistic account
      const optimisticAccount: FiatAccount = {
        id: `temp-${Date.now()}`,
        accountName: newAccount.accountName,
        accountNumber: newAccount.accountNumber,
        type: newAccount.type,
        provider: newAccount.provider,
        currency: newAccount.currency || "GHS",
        isVerified: false,
        isDefault: false,
        isActive: true,
        label: newAccount.label,
        description: newAccount.description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Optimistically update all list queries
      // This will update both the "all accounts" query (lists()) and any type-specific queries
      queryClient.setQueriesData<FiatAccount[]>(
        { queryKey: fiatAccountsQueryKeys.lists() },
        (old = []) => [...old, optimisticAccount]
      );

      return { previousQueries };
    },
    
    onSuccess: (data) => {
      // Invalidate and refetch all list queries to get the real data
      queryClient.invalidateQueries({ 
        queryKey: fiatAccountsQueryKeys.lists(),
      });
      toast.success("Account Added", {
        description: data.message || "Your fiat account has been added successfully.",
      });
    },
    
    onError: (error: unknown, _variables, context) => {
      // Rollback optimistic update on error
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          if (data !== undefined) {
            queryClient.setQueryData(queryKey, data);
          }
        });
      }
      
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to Add Account", {
        description: ErrorHandler.getUserMessage(apiError),
      });
      ErrorHandler.logError(apiError, { action: "create_fiat_account" });
    },
  });
}