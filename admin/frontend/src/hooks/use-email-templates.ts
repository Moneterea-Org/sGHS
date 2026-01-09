import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import {
  mailService,
  EmailTemplateResponse,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
} from "@/services/mail.service";

interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

// Centralized query keys
const emailTemplatesQueryKeys = {
  all: ["email-templates"] as const,
  lists: () => [...emailTemplatesQueryKeys.all, "list"] as const,
  list: () => [...emailTemplatesQueryKeys.lists()] as const,
  details: () => [...emailTemplatesQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...emailTemplatesQueryKeys.details(), id] as const,
};

// Get all email templates
export function useEmailTemplates(initialData?: EmailTemplateResponse[]) {
  return useQuery<EmailTemplateResponse[], AxiosError<ApiErrorResponse>>({
    queryKey: emailTemplatesQueryKeys.list(),
    queryFn: () => mailService.getAll(),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Get email template by ID
export function useEmailTemplateById(id: string, enabled: boolean = true) {
  return useQuery<EmailTemplateResponse, AxiosError<ApiErrorResponse>>({
    queryKey: emailTemplatesQueryKeys.detail(id),
    queryFn: () => mailService.getById(id),
    enabled: enabled && !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Create email template mutation
export function useCreateEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateEmailTemplateDto) => mailService.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: emailTemplatesQueryKeys.lists(),
      });
      toast.success("Email template created successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data?.message ?? "Failed to create email template";
      toast.error(message);
    },
  });
}

// Update email template mutation
export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateEmailTemplateDto }) =>
      mailService.update(id, dto),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: emailTemplatesQueryKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: emailTemplatesQueryKeys.detail(data.id),
      });
      toast.success("Email template updated successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data?.message ?? "Failed to update email template";
      toast.error(message);
    },
  });
}

// Delete email template mutation
export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => mailService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: emailTemplatesQueryKeys.lists(),
      });
      toast.success("Email template deleted successfully");
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message =
        error.response?.data?.message ?? "Failed to delete email template";
      toast.error(message);
    },
  });
}
