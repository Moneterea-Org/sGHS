"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type {
  InitiatedMint,
  PendingMint,
  FailedMint,
  CompletedMint,
  MintsListResponse,
} from "@/lib/api/mints";
import { mintsApi } from "@/lib/api/mints";
import {
  getMockMintsInitiated,
  getMockMintsPending,
  getMockMintsFailed,
  getMockMintsCompleted,
} from "@/lib/api/mints.mock";
import { ErrorHandler } from "@/lib/errors/handler";

const params = { limit: 20, offset: 0 };

export const mintsQueryKeys = {
  all: ["mints"] as const,
  initiated: () => [...mintsQueryKeys.all, "initiated", params] as const,
  pending: () => [...mintsQueryKeys.all, "pending", params] as const,
  failed: () => [...mintsQueryKeys.all, "failed", params] as const,
  completed: () => [...mintsQueryKeys.all, "completed", params] as const,
};

function useMintsInitiated(
  initialData?: MintsListResponse<InitiatedMint>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: mintsQueryKeys.initiated(),
    queryFn: () => getMockMintsInitiated(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

function useMintsPending(
  initialData?: MintsListResponse<PendingMint>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: mintsQueryKeys.pending(),
    queryFn: () => getMockMintsPending(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

function useMintsFailed(
  initialData?: MintsListResponse<FailedMint>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: mintsQueryKeys.failed(),
    queryFn: () => getMockMintsFailed(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

function useMintsCompleted(
  initialData?: MintsListResponse<CompletedMint>,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: mintsQueryKeys.completed(),
    queryFn: () => getMockMintsCompleted(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useApproveMint(mintId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { approved: boolean; notes?: string }) =>
      mintsApi.approveMint(mintId, body),
    onSuccess: () => {
      toast.success("Mint updated");
      queryClient.invalidateQueries({ queryKey: mintsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Action failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}

export function useRetryMint(mintId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notes?: string) => mintsApi.retryMint(mintId, notes),
    onSuccess: () => {
      toast.success("Retry initiated");
      queryClient.invalidateQueries({ queryKey: mintsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Retry failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}

export function useArchiveMint(mintId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => mintsApi.archiveMint(mintId),
    onSuccess: () => {
      toast.success("Mint archived");
      queryClient.invalidateQueries({ queryKey: mintsQueryKeys.all });
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Archive failed", { description: ErrorHandler.getUserMessage(apiError) });
    },
  });
}

export {
  useMintsInitiated,
  useMintsPending,
  useMintsFailed,
  useMintsCompleted,
};
