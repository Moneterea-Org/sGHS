import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { kycService, type KycDetails, type ApproveRejectKycDto } from "@/services/frontend/kyc.service";
import { type KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
import { toast } from "sonner";

// Centralized query keys
const kycQueryKeys = {
  all: ["kyc"] as const,
  lists: () => [...kycQueryKeys.all, "list"] as const,
  list: () => [...kycQueryKeys.lists()] as const,
  details: (id: string) => [...kycQueryKeys.all, "details", id] as const,
  overview: () => [...kycQueryKeys.all, "overview"] as const,
};

// Get all KYC/AML Overview data
export function useKycAmlOverview() {
  return useQuery<KycAmlOverview>({
    queryKey: kycQueryKeys.overview(),
    queryFn: kycService.getKycAmlOverview,
    staleTime: 5 * 60 * 1000,
  });
}

// Get all pending verifications
export function usePendingVerifications() {
  return useQuery({
    queryKey: kycQueryKeys.list(),
    queryFn: kycService.getPendingVerifications,
    staleTime: 5 * 60 * 1000,
  });
}

// Get all pending verifications
export function useApprovedVerifications() {
  return useQuery({
    queryKey: kycQueryKeys.list(),
    queryFn: kycService.getApprovedVerifications,
    staleTime: 5 * 60 * 1000,
  });
}

// Get all pending verifications
export function useFailedVerifications() {
  return useQuery({
    queryKey: kycQueryKeys.list(),
    queryFn: kycService.getFailedVerifications,
    staleTime: 5 * 60 * 1000,
  });
}

// Get KYC details by KYC record ID (verificationId)
export function useKycDetails(verificationId: string | null) {
  return useQuery({
    queryKey: kycQueryKeys.details(verificationId || ""),
    queryFn: async () => {
      if (!verificationId) {
        throw new Error("KYC record ID is required");
      }
      return await kycService.getKycDetailsById(verificationId);
    },
    enabled: !!verificationId,
    staleTime: 2 * 60 * 1000,
  });
}

// Approve or reject KYC mutation
export function useApproveRejectKyc() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      verificationId,
      decision,
    }: {
      verificationId: string;
      decision: ApproveRejectKycDto;
    }) => kycService.approveRejectKyc(verificationId, decision),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.details(variables.verificationId) });
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.list() });
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.overview() });
      toast.success(
        variables.decision.approved
          ? "KYC approved successfully"
          : "KYC rejected successfully"
      );
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Failed to update KYC status"
      );
    },
  });
}

// Review individual step mutation
export function useReviewStep() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      verificationId,
      step,
      status,
      reason,
      notes,
    }: {
      verificationId: string;
      step: string;
      status: "COMPLETED" | "FAILED" | "IN_PROGRESS";
      reason?: string;
      notes?: string;
    }) => kycService.reviewStep(verificationId, step, status, reason, notes),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.details(variables.verificationId) });
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.overview() });
      const statusMessage = 
        variables.status === "COMPLETED" ? "approved" :
        variables.status === "FAILED" ? "rejected" :
        "marked as in progress";
      toast.success(`Step ${variables.step} ${statusMessage}`);
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Failed to update step status"
      );
    },
  });
}