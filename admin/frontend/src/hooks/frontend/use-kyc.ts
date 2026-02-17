import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { kycService, type KycDetails, type ApproveRejectKycDto } from "@/services/frontend/kyc.service";
import { type KycAmlOverview } from "@/app/(main)/platform/frontend/kyc-aml/overview/_components/schema";
import { type ApprovedVerification } from "@/app/(main)/platform/frontend/kyc-aml/approved-verifications/_components/schema";
import { type PendingVerification } from "@/app/(main)/platform/frontend/kyc-aml/pending-verifications/_components/schema";
import { type FailedVerification } from "@/app/(main)/platform/frontend/kyc-aml/failed-verifications/_components/schema";
import { toast } from "sonner";

// Centralized query keys
const kycQueryKeys = {
  all: ["kyc"] as const,
  lists: () => [...kycQueryKeys.all, "list"] as const,
  list: () => [...kycQueryKeys.lists()] as const,
  pending: () => [...kycQueryKeys.lists(), "pending"] as const,
  approved: () => [...kycQueryKeys.lists(), "approved"] as const,
  failed: () => [...kycQueryKeys.lists(), "failed"] as const,
  details: (id: string) => [...kycQueryKeys.all, "details", id] as const,
  overview: () => [...kycQueryKeys.all, "overview"] as const,
};

// Get all KYC/AML Overview data
export function useKycAmlOverview(
  initialData?: KycAmlOverview,
  initialDataUpdatedAt?: number
) {
  return useQuery<KycAmlOverview>({
    queryKey: kycQueryKeys.overview(),
    queryFn: kycService.getKycAmlOverview,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Poll every 60 seconds for real-time updates
  });
}

// Get all pending verifications
export function usePendingVerifications(initialData?: PendingVerification[]) {
  return useQuery<PendingVerification[]>({
    queryKey: kycQueryKeys.pending(),
    queryFn: kycService.getPendingVerifications,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000,
  });
}

// Get all approved verifications
export function useApprovedVerifications(initialData?: ApprovedVerification[]) {
  return useQuery<ApprovedVerification[]>({
    queryKey: kycQueryKeys.approved(),
    queryFn: kycService.getApprovedVerifications,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000,
  });
}

// Get all failed verifications
export function useFailedVerifications(initialData?: FailedVerification[]) {
  return useQuery<FailedVerification[]>({
    queryKey: kycQueryKeys.failed(),
    queryFn: kycService.getFailedVerifications,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: 5 * 60 * 1000,
  });
}

// Get KYC details by KYC record ID (verificationId)
export function useKycDetails(
  verificationId: string | null,
  initialData?: KycDetails,
  type?: "INDIVIDUAL" | "BUSINESS"
) {
  return useQuery<KycDetails>({
    queryKey: kycQueryKeys.details(verificationId || ""),
    queryFn: async () => {
      if (!verificationId) {
        throw new Error("KYC record ID is required");
      }
      // Use type from initialData if not provided
      const kycType = type || initialData?.type;
      return await kycService.getKycDetailsById(verificationId, kycType);
    },
    enabled: !!verificationId,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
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
      type,
    }: {
      verificationId: string;
      decision: ApproveRejectKycDto;
      type?: "INDIVIDUAL" | "BUSINESS";
    }) => kycService.approveRejectKyc(verificationId, decision, type),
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
      type,
    }: {
      verificationId: string;
      step: string;
      status: "COMPLETED" | "FAILED" | "IN_PROGRESS";
      reason?: string;
      notes?: string;
      type?: "INDIVIDUAL" | "BUSINESS";
    }) => kycService.reviewStep(verificationId, step, status, reason, notes, type),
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