"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { feeStructuresApi, type CreateFeeStructureRequest, type FeeStructure } from "@/lib/api/fee-structures";
import { ErrorHandler } from "@/lib/errors/handler";
import { feeStructuresQueryKeys } from "./use-fee-structures";

export function useCreateFeeStructure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFeeStructureRequest) => feeStructuresApi.create(data),
    onSuccess: (newFeeStructure) => {
      // Update cache with new fee structure
      queryClient.setQueryData<FeeStructure[]>(feeStructuresQueryKeys.list(), (current) => {
        const existing = Array.isArray(current) ? current : [];
        return [newFeeStructure, ...existing];
      });
      toast.success("Fee structure created successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to create fee structure", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: feeStructuresQueryKeys.all, refetchType: "all" });
    },
  });
}

