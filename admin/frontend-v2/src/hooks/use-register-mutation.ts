"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { authApi, type CreateStaffRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (payload: CreateStaffRequest) => authApi.createStaff(payload),
    onSuccess: () => {
      toast.success("Account created", {
        description: "You can now log in with your new credentials.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Registration failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
