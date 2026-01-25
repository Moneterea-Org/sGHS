"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { paymentAccountsApi, type CreatePaymentAccountRequest, type UpdatePaymentAccountRequest } from "@/lib/api/payment-accounts";
import { ErrorHandler } from "@/lib/errors/handler";
import { paymentAccountsQueryKeys } from "./use-payment-accounts";

export const supportedBanksQueryKeys = {
  all: ["supported-banks"] as const,
  list: () => [...supportedBanksQueryKeys.all, "list"] as const,
};

export function useCreatePaymentAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePaymentAccountRequest) => paymentAccountsApi.create(data),
    onSuccess: (newAccount) => {
      try {
        // Update all payment account lists
        queryClient.setQueryData(paymentAccountsQueryKeys.lists(), (current: any) => {
          if (!Array.isArray(current)) return [newAccount];
          return [...current, newAccount];
        });

        // Update specific query keys
        queryClient.setQueryData(
          paymentAccountsQueryKeys.list({ includeInactive: true }),
          (current: any) => {
            if (!Array.isArray(current)) return [newAccount];
            return [...current, newAccount];
          },
        );

        queryClient.setQueryData(
          paymentAccountsQueryKeys.list({ includeInactive: false }),
          (current: any) => {
            if (!Array.isArray(current)) return newAccount.isActive ? [newAccount] : current;
            return newAccount.isActive ? [...current, newAccount] : current;
          },
        );

        toast.success("Payment account created successfully");
      } catch (error) {
        // If cache update fails, still show success since the account was created
        console.error("Failed to update cache:", error);
        toast.success("Payment account created successfully");
      }
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to create payment account", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useUpdatePaymentAccount(accountId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePaymentAccountRequest) => paymentAccountsApi.update(accountId, data),
    onSuccess: (updatedAccount) => {
      // Update all payment account lists
      queryClient.setQueryData(paymentAccountsQueryKeys.lists(), (current: any) => {
        if (!Array.isArray(current)) return current;
        return current.map((account: any) => (account.id === accountId ? updatedAccount : account));
      });

      // Update specific query keys
      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: true }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.map((account: any) => (account.id === accountId ? updatedAccount : account));
        },
      );

      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: false }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.map((account: any) => (account.id === accountId ? updatedAccount : account));
        },
      );

      // Update detail query
      queryClient.setQueryData(paymentAccountsQueryKeys.detail(accountId), updatedAccount);

      toast.success("Payment account updated successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to update payment account", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useDeletePaymentAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (accountId: string) => paymentAccountsApi.delete(accountId),
    onSuccess: (_, accountId) => {
      // Remove from all payment account lists
      queryClient.setQueryData(paymentAccountsQueryKeys.lists(), (current: any) => {
        if (!Array.isArray(current)) return current;
        return current.filter((account: any) => account.id !== accountId);
      });

      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: true }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.filter((account: any) => account.id !== accountId);
        },
      );

      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: false }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.filter((account: any) => account.id !== accountId);
        },
      );

      // Remove detail query
      queryClient.removeQueries({ queryKey: paymentAccountsQueryKeys.detail(accountId) });

      toast.success("Payment account deleted successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to delete payment account", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useTogglePaymentAccountStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (accountId: string) => paymentAccountsApi.toggleStatus(accountId),
    onSuccess: (updatedAccount) => {
      // Update all payment account lists
      queryClient.setQueryData(paymentAccountsQueryKeys.lists(), (current: any) => {
        if (!Array.isArray(current)) return current;
        return current.map((account: any) => (account.id === updatedAccount.id ? updatedAccount : account));
      });

      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: true }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.map((account: any) => (account.id === updatedAccount.id ? updatedAccount : account));
        },
      );

      queryClient.setQueryData(
        paymentAccountsQueryKeys.list({ includeInactive: false }),
        (current: any) => {
          if (!Array.isArray(current)) return current;
          // If account became inactive, remove it from active-only list
          if (!updatedAccount.isActive) {
            return current.filter((account: any) => account.id !== updatedAccount.id);
          }
          // If account became active, add it if not already present
          const exists = current.some((account: any) => account.id === updatedAccount.id);
          return exists ? current : [...current, updatedAccount];
        },
      );

      // Update detail query
      queryClient.setQueryData(paymentAccountsQueryKeys.detail(updatedAccount.id), updatedAccount);

      toast.success(`Payment account ${updatedAccount.isActive ? "activated" : "deactivated"} successfully`);
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to toggle payment account status", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: paymentAccountsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useAddSupportedBanks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (banks: string[]) => paymentAccountsApi.addSupportedBanks(banks),
    onSuccess: () => {
      // Invalidate supported banks list to refetch
      queryClient.invalidateQueries({ queryKey: supportedBanksQueryKeys.all, refetchType: "all" });
      toast.success("Banks added successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to add banks", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useDeleteSupportedBank() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (value: string) => paymentAccountsApi.deleteSupportedBank(value),
    onSuccess: () => {
      // Invalidate supported banks list to refetch
      queryClient.invalidateQueries({ queryKey: supportedBanksQueryKeys.all, refetchType: "all" });
      toast.success("Bank removed successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to delete bank", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
