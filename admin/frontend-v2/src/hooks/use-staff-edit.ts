"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { staffApi, type UpdateStaffRequest, type UploadStaffDocumentRequest } from "@/lib/api/staff";
import { staffQueryKeys } from "@/hooks/use-staff-list";
import { ErrorHandler } from "@/lib/errors/handler";

export function useUpdateStaff(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateStaffRequest) => staffApi.update(staffId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.detail(staffId) });
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.list() });
      toast.success("Staff updated", {
        description: "Profile details saved successfully.",
      });
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Update failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useUpdateStaffProfileImage(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => staffApi.updateProfileImage(staffId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.detail(staffId) });
      toast.success("Profile image updated");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Upload failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useUploadStaffDocument(staffId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadStaffDocumentRequest) =>
      staffApi.uploadDocument(staffId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffQueryKeys.documents(staffId) });
      toast.success("Document uploaded");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Upload failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}
