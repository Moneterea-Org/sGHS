"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { emailTemplatesApi, type EmailTemplate, type CreateEmailTemplateRequest, type UpdateEmailTemplateRequest } from "@/lib/api/email-templates";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";

export const emailTemplatesQueryKeys = {
  all: ["email-templates"] as const,
  lists: () => [...emailTemplatesQueryKeys.all, "list"] as const,
  list: () => [...emailTemplatesQueryKeys.lists()] as const,
  details: () => [...emailTemplatesQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...emailTemplatesQueryKeys.details(), id] as const,
};

export function useEmailTemplates(initialData?: EmailTemplate[]) {
  return useQuery<EmailTemplate[]>({
    queryKey: emailTemplatesQueryKeys.list(),
    queryFn: () => emailTemplatesApi.getAll(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useEmailTemplateById(id: string, enabled: boolean = true) {
  return useQuery<EmailTemplate>({
    queryKey: emailTemplatesQueryKeys.detail(id),
    queryFn: () => emailTemplatesApi.getById(id),
    enabled: enabled && !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateEmailTemplateRequest) => emailTemplatesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesQueryKeys.lists() });
      toast.success("Email template created successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to create email template", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEmailTemplateRequest }) =>
      emailTemplatesApi.update(id, data),
    onSuccess: (updatedTemplate) => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: emailTemplatesQueryKeys.detail(updatedTemplate.id) });
      toast.success("Email template updated successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to update email template", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => emailTemplatesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplatesQueryKeys.lists() });
      toast.success("Email template deleted successfully");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Failed to delete email template", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
  });
}

