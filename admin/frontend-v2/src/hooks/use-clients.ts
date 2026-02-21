"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { clientsApi, type ClientListItem } from "@/lib/api/clients";
import { ErrorHandler } from "@/lib/errors/handler";

export const clientsQueryKeys = {
  all: ["clients"] as const,
  list: () => [...clientsQueryKeys.all, "list"] as const,
  detail: (clientId: string) => [...clientsQueryKeys.all, "detail", clientId] as const,
};

export function useClients() {
  return useQuery<ClientListItem[]>({
    queryKey: clientsQueryKeys.list(),
    queryFn: () => clientsApi.getClients(),
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });
}

export function useClientDetails(clientId: string) {
  return useQuery<ClientListItem>({
    queryKey: clientsQueryKeys.detail(clientId),
    queryFn: () => clientsApi.getClientDetails(clientId),
    enabled: Boolean(clientId),
    staleTime: 60 * 1000,
  });
}

export function useActivateClient(clientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clientsApi.activateClient(clientId),
    onSuccess: (updatedClient) => {
      // Update cache with server response
      queryClient.setQueryData<ClientListItem[]>(clientsQueryKeys.list(), (current) => {
        if (!current) return current;
        return current.map((client) => (client.id === clientId ? updatedClient : client));
      });
      queryClient.setQueryData<ClientListItem>(clientsQueryKeys.detail(clientId), (current) => ({
        ...(current ?? updatedClient),
        ...updatedClient,
      }));
      toast.success("Client activated");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Activation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useDeactivateClient(clientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clientsApi.deactivateClient(clientId),
    onSuccess: () => {
      // Update cache with deactivated status
      queryClient.setQueryData<ClientListItem[]>(clientsQueryKeys.list(), (current) => {
        if (!current) return current;
        return current.map((client) =>
          client.id === clientId
            ? {
                ...client,
                status: "inactive",
                accountStatus: "inactive",
              }
            : client
        );
      });
      queryClient.setQueryData<ClientListItem>(clientsQueryKeys.detail(clientId), (current) =>
        current
          ? {
              ...current,
              status: "inactive",
              accountStatus: "inactive",
            }
          : current
      );
      toast.success("Client deactivated");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Deactivation failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.all, refetchType: "all" });
    },
  });
}
