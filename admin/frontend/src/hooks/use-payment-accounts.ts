import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { paymentAccountsService } from "@/services/payment-accounts.service";
import { PaymentAccount, CreatePaymentAccountDto, UpdatePaymentAccountDto, PaymentMethod, ApiErrorResponse } from "@/types/payment-accounts";

// Centralized query keys
const paymentAccountsQueryKeys = {
  all: ["payment-accounts"] as const,
  lists: () => [...paymentAccountsQueryKeys.all, "list"] as const,
  list: (paymentMethod?: PaymentMethod, includeInactive?: boolean) =>
    [...paymentAccountsQueryKeys.lists(), paymentMethod, includeInactive] as const,
  details: () => [...paymentAccountsQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...paymentAccountsQueryKeys.details(), id] as const,
};

// Get all payment accounts
// Semi-static data: payment accounts change moderately, cache for 5 minutes
export function useAllPaymentAccounts(
  paymentMethod?: PaymentMethod,
  includeInactive?: boolean,
  initialData?: PaymentAccount[]
) {
  return useQuery<PaymentAccount[]>({
    queryKey: paymentAccountsQueryKeys.list(paymentMethod, includeInactive),
    queryFn: () => paymentAccountsService.getAll(paymentMethod, includeInactive),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000, // 5 minutes - semi-static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus
  });
}

// Get single payment account
export function usePaymentAccountById(id: string) {
  return useQuery<PaymentAccount>({
    queryKey: paymentAccountsQueryKeys.detail(id),
    queryFn: () => paymentAccountsService.getById(id),
    enabled: !!id,
  });
}

// Create payment account
export function useCreatePaymentAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePaymentAccountDto) => paymentAccountsService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.lists() });
      toast.success("Payment account created successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to create payment account";
      toast.error(message);
    },
  });
}

// Update payment account
export function useUpdatePaymentAccount(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePaymentAccountDto) => paymentAccountsService.update(id, data),
    onSuccess: (updatedAccount) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PaymentAccount[]>(
        { queryKey: paymentAccountsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map((account) =>
            account.id === updatedAccount.id ? updatedAccount : account
          );
        }
      );
      
      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.detail(updatedAccount.id) });
      queryClient.setQueryData(paymentAccountsQueryKeys.detail(updatedAccount.id), updatedAccount);
      toast.success("Payment account updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to update payment account";
      toast.error(message);
    },
  });
}

// Delete payment account
export function useDeletePaymentAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => paymentAccountsService.delete(id),
    onSuccess: (_, deletedId) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PaymentAccount[]>(
        { queryKey: paymentAccountsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.filter((account) => account.id !== deletedId);
        }
      );
      
      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.lists() });
      toast.success("Payment account deleted successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to delete payment account";
      toast.error(message);
    },
  });
}

// Toggle payment account status
export function useTogglePaymentAccountStatus(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (isActive: boolean) => {
      return paymentAccountsService.update(id, { isActive });
    },
    onSuccess: (updatedAccount) => {
      // Update the list cache directly for immediate UI update
      queryClient.setQueriesData<PaymentAccount[]>(
        { queryKey: paymentAccountsQueryKeys.lists() },
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map((account) =>
            account.id === updatedAccount.id ? updatedAccount : account
          );
        }
      );
      
      // Also invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.detail(updatedAccount.id) });
      queryClient.setQueryData(paymentAccountsQueryKeys.detail(updatedAccount.id), updatedAccount);
      toast.success(
        updatedAccount.isActive
          ? "Payment account activated successfully"
          : "Payment account deactivated successfully"
      );
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to update payment account status";
      toast.error(message);
    },
  });
}

// Get supported banks
// Static data: supported banks rarely change, cache for 10 minutes
export function useSupportedBanks() {
  return useQuery<Array<{ name: string; value: string }>>({
    queryKey: ["supported-banks"] as const,
    queryFn: () => paymentAccountsService.getSupportedBanks(),
    staleTime: 10 * 60 * 1000, // 10 minutes - static data
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on focus for static data
  });
}

// Add supported banks
export function useAddSupportedBanks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (banks: string[]) => paymentAccountsService.addSupportedBanks(banks),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supported-banks"] });
      toast.success("Supported banks added successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to add supported banks";
      toast.error(message);
    },
  });
}

