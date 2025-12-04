import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { clientsService } from "@/services/clients.service";
import { Client } from "@/app/(main)/platform/frontend/clients/_components/schema";
import {
  ClientDetails,
  ActivateClientResponse,
  SetCustomLimitsRequest,
  TemporaryIncreaseLimitsRequest,
  ReduceLimitsForRiskRequest,
  ApiErrorResponse,
} from "@/types/client-details";

// Centralized query keys
const clientsQueryKeys = {
  all: ["clients"] as const,
  clients: () => [...clientsQueryKeys.all, "list"] as const,
  client: (id: string) => [...clientsQueryKeys.all, "detail", id] as const,
  clientDetails: (id: string) => [...clientsQueryKeys.all, "details", id] as const,
};

// Get all clients
export function useClients(initialData?: Client[]) {
  return useQuery<Client[], AxiosError<ApiErrorResponse>>({
    queryKey: clientsQueryKeys.clients(),
    queryFn: () => clientsService.getAll(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get client by ID
export function useClient(id: string, enabled: boolean = true) {
  return useQuery<Client, AxiosError<ApiErrorResponse>>({
    queryKey: clientsQueryKeys.client(id),
    queryFn: () => clientsService.getById(id),
    enabled: enabled && !!id,
    staleTime: 30 * 1000, // 30 seconds
  });
}

// Get client details (full profile)
export function useClientDetails(
  clientId: string,
  enabled: boolean = true,
  initialData?: ClientDetails
) {
  return useQuery<ClientDetails, AxiosError<ApiErrorResponse>>({
    queryKey: clientsQueryKeys.clientDetails(clientId),
    queryFn: () => clientsService.getClientDetails(clientId),
    enabled: enabled && !!clientId,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
  });
}

// Activate client mutation
export function useActivateClient() {
  const queryClient = useQueryClient();

  return useMutation<ActivateClientResponse, AxiosError<ApiErrorResponse>, string>({
    mutationFn: (clientId: string) => clientsService.activateClient(clientId),
    onSuccess: (data, clientId) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(clientId) });
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.client(clientId) });
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clients() });
      toast.success(data.message || "Client activated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to activate client";
      toast.error(message);
    },
  });
}

// Deactivate client mutation
export function useDeactivateClient() {
  const queryClient = useQueryClient();

  return useMutation<void, AxiosError<ApiErrorResponse>, string>({
    mutationFn: (clientId: string) => clientsService.deactivateClient(clientId),
    onSuccess: (_, clientId) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(clientId) });
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.client(clientId) });
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clients() });
      toast.success("Client deactivated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to deactivate client";
      toast.error(message);
    },
  });
}

// Set custom limits mutation
export function useSetCustomLimits() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    AxiosError<ApiErrorResponse>,
    { userId: string; request: SetCustomLimitsRequest }
  >({
    mutationFn: ({ userId, request }) => clientsService.setCustomLimits(userId, request),
    onSuccess: (data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(userId) });
      toast.success(data.message || "Custom limits set successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to set custom limits";
      toast.error(message);
    },
  });
}

// Temporary increase limits mutation
export function useTemporaryIncreaseLimits() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    AxiosError<ApiErrorResponse>,
    { userId: string; request: TemporaryIncreaseLimitsRequest }
  >({
    mutationFn: ({ userId, request }) =>
      clientsService.temporaryIncreaseLimits(userId, request),
    onSuccess: (data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(userId) });
      toast.success(data.message || "Limits temporarily increased");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to increase limits";
      toast.error(message);
    },
  });
}

// Reduce limits for risk mutation
export function useReduceLimitsForRisk() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    AxiosError<ApiErrorResponse>,
    { userId: string; request: ReduceLimitsForRiskRequest }
  >({
    mutationFn: ({ userId, request }) => clientsService.reduceLimitsForRisk(userId, request),
    onSuccess: (data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(userId) });
      toast.success(data.message || "Limits reduced for risk management");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to reduce limits";
      toast.error(message);
    },
  });
}

// Reset limits mutation
export function useResetLimits() {
  const queryClient = useQueryClient();

  return useMutation<any, AxiosError<ApiErrorResponse>, string>({
    mutationFn: (userId: string) => clientsService.resetLimits(userId),
    onSuccess: (data, userId) => {
      queryClient.invalidateQueries({ queryKey: clientsQueryKeys.clientDetails(userId) });
      toast.success(data.message || "Limits reset to tier defaults");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data?.message ?? "Failed to reset limits";
      toast.error(message);
    },
  });
}

