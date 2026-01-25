"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  kycApi,
  type ApproveKycRequest,
  type KycDetails,
  type KycRecordType,
  type KycStatus,
  type KycVerificationStep,
  type PendingKycRecord,
  type RejectKycRequest,
  type ReviewKycStepRequest,
} from "@/lib/api/kyc";
import { ErrorHandler } from "@/lib/errors/handler";
import { pendingKycQueryKeys } from "./use-pending-kyc";

export const kycQueryKeys = {
  all: ["kyc"] as const,
  detail: (kycId: string) => [...kycQueryKeys.all, "detail", kycId] as const,
};

export function useKycDetails(kycId: string, type?: KycRecordType) {
  return useQuery<KycDetails>({
    queryKey: kycQueryKeys.detail(`${kycId}-${type ?? "auto"}`),
    queryFn: () => kycApi.getKycDetailsById(kycId, type),
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });
}

export function useApproveKyc(kycId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tier, notes, type }: ApproveKycRequest & { type: KycRecordType }) =>
      kycApi.approveKyc(kycId, { tier, notes }, type),
    onSuccess: (response, variables) => {
      // Find the actual query key (may include type suffix)
      const queryKeyWithType = kycQueryKeys.detail(`${kycId}-${variables.type ?? "auto"}`);
      const queryKeyAuto = kycQueryKeys.detail(`${kycId}-auto`);

      // Update KYC details cache with approved status - mark all steps as completed
      const updateData = (current: KycDetails | undefined) => {
        if (!current) return current;
        const now = new Date().toISOString();
        const expectedSteps = current.type === "BUSINESS" ? businessStepKeys : standardStepKeys;
        
        // Mark all steps as completed
        const updatedSteps: Record<string, KycVerificationStep> = {};
        for (const stepKey of expectedSteps) {
          updatedSteps[stepKey] = {
            status: "COMPLETED",
            completedAt: now,
            riskScore: current.verificationSteps?.[stepKey]?.riskScore ?? null,
          };
        }

        return {
          ...current,
          overallStatus: "VERIFIED" as KycStatus,
          overallProgress: 100,
          verificationSteps: {
            ...current.verificationSteps,
            ...updatedSteps,
          },
          reviewInfo: {
            ...current.reviewInfo,
            reviewedAt: now,
            rejectionReason: null,
          },
        };
      };

      // Update both possible query keys
      queryClient.setQueryData<KycDetails>(queryKeyWithType, updateData);
      queryClient.setQueryData<KycDetails>(queryKeyAuto, updateData);

      // Remove from pending list (no longer pending)
      const allPendingQueries = queryClient.getQueryCache().findAll({ queryKey: pendingKycQueryKeys.all });
      for (const query of allPendingQueries) {
        queryClient.setQueryData<PendingKycRecord[]>(query.queryKey, (current) => {
          if (!current) return current;
          return current.filter((record) => record.id !== kycId);
        });
      }

      toast.success(response.message || "KYC approved");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Approval failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Only invalidate pending list, not the detail (we already updated it)
      queryClient.invalidateQueries({ queryKey: pendingKycQueryKeys.all, refetchType: "all" });
    },
  });
}

export function useRejectKyc(kycId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reason, notes, type }: RejectKycRequest & { type: KycRecordType }) =>
      kycApi.rejectKyc(kycId, { reason, notes }, type),
    onSuccess: (response, variables) => {
      // Find the actual query key (may include type suffix)
      const queryKeyWithType = kycQueryKeys.detail(`${kycId}-${variables.type ?? "auto"}`);
      const queryKeyAuto = kycQueryKeys.detail(`${kycId}-auto`);

      // Update function to apply rejected status
      const updateData = (current: KycDetails | undefined): KycDetails | undefined => {
        if (!current) return current;
        const now = new Date().toISOString();
        return {
          ...current,
          overallStatus: "REJECTED" as KycStatus,
          reviewInfo: {
            ...current.reviewInfo,
            reviewedAt: now,
            rejectionReason: variables.reason,
          },
        } as KycDetails;
      };

      // Update both possible query keys (with type and auto)
      queryClient.setQueryData<KycDetails>(queryKeyWithType, updateData);
      queryClient.setQueryData<KycDetails>(queryKeyAuto, updateData);

      // Remove from pending list (no longer pending)
      const allPendingQueries = queryClient.getQueryCache().findAll({ queryKey: pendingKycQueryKeys.all });
      for (const query of allPendingQueries) {
        queryClient.setQueryData<PendingKycRecord[]>(query.queryKey, (current) => {
          if (!current) return current;
          return current.filter((record) => record.id !== kycId);
        });
      }

      toast.success(response.message || "KYC rejected");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Rejection failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Only invalidate pending list, not the detail (we already updated it)
      queryClient.invalidateQueries({ queryKey: pendingKycQueryKeys.all, refetchType: "all" });
    },
  });
}

// Step labels for each KYC type - must match the component
const standardStepKeys = [
  "documentValidation",
  "faceMatch",
  "sanctionsScreening",
  "addressValidation",
  "riskScoring",
  "approvalAudit",
];

const businessStepKeys = [
  "businessRegistration",
  "companyDocuments",
  "directorsKyc",
  "uboVerification",
  "businessAddress",
  "sanctionsScreening",
  "businessActivity",
  "riskAssessment",
];

export function useReviewKycStep(kycId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ step, status, notes, type }: ReviewKycStepRequest & { type: KycRecordType }) =>
      kycApi.reviewStep(kycId, { step, status, notes }, type),
    onSuccess: (_response, variables) => {
      let shouldRemoveFromPending = false;

      // Update function to apply step status changes
      const updateData = (current: KycDetails | undefined): KycDetails | undefined => {
        if (!current) return current;
        const now = new Date().toISOString();
        const isCompleted = variables.status === "COMPLETED";
        
        // Get expected steps for this KYC type
        const expectedSteps = current.type === "BUSINESS" ? businessStepKeys : standardStepKeys;
        const maxSteps = expectedSteps.length;
        
        // Update the specific step - create a completely new object to ensure React detects the change
        const currentStep = current.verificationSteps?.[variables.step];
        const updatedSteps = {
          ...(current.verificationSteps ?? {}),
          [variables.step]: {
            ...(currentStep ?? {}),
            status: variables.status,
            completedAt: isCompleted ? now : (currentStep?.completedAt ?? null),
            riskScore: currentStep?.riskScore ?? null,
          },
        };

        // Calculate new progress - only count steps that exist in expectedSteps
        const completedSteps = expectedSteps.filter((stepKey) => {
          const step = updatedSteps[stepKey];
          const stepStatus = step?.status?.toLowerCase();
          return stepStatus === "completed" || stepStatus === "verified";
        }).length;
        
        const newProgress = Math.round((completedSteps / maxSteps) * 100);
        const allStepsCompleted = completedSteps === maxSteps;

        // If all steps are completed and not already verified/rejected, mark as verified
        const updatedStatus = allStepsCompleted && current.overallStatus !== "REJECTED" 
          ? "VERIFIED" 
          : current.overallStatus;

        // Track if we should remove from pending list
        if (updatedStatus === "VERIFIED" && current.overallStatus !== "VERIFIED") {
          shouldRemoveFromPending = true;
        }

        // Create a completely new object to ensure React Query detects the change
        return {
          ...current,
          overallStatus: updatedStatus as KycStatus,
          verificationSteps: updatedSteps,
          overallProgress: newProgress,
          reviewInfo: allStepsCompleted && current.overallStatus !== "REJECTED" ? {
            ...(current.reviewInfo ?? {}),
            reviewedAt: now,
            rejectionReason: null,
          } : current.reviewInfo,
        };
      };

      // Update the query keys - try all possible combinations
      // The component might be using "auto" if type was undefined, or the actual type
      const possibleKeys = [
        kycQueryKeys.detail(`${kycId}-${variables.type}`),
        kycQueryKeys.detail(`${kycId}-auto`),
        kycQueryKeys.detail(kycId), // Fallback for old format
      ];

      for (const queryKey of possibleKeys) {
        queryClient.setQueryData<KycDetails>(queryKey, updateData);
      }

      // Also find and update any other queries that match this KYC ID (in case of edge cases)
      const allDetailQueries = queryClient.getQueryCache().findAll({
        queryKey: kycQueryKeys.all,
        exact: false,
      });

      for (const query of allDetailQueries) {
        const queryKey = query.queryKey;
        // Check if this query is for the same KYC ID (query key format: ["kyc", "detail", "kycId-type"])
        if (queryKey.length >= 3) {
          const keyString = queryKey[2]?.toString() || "";
          if (keyString.startsWith(kycId) && !possibleKeys.some(k => JSON.stringify(k) === JSON.stringify(queryKey))) {
            queryClient.setQueryData<KycDetails>(queryKey, updateData);
          }
        }
      }

      // If all steps completed and status changed to VERIFIED, remove from pending list
      if (shouldRemoveFromPending) {
        const allPendingQueries = queryClient.getQueryCache().findAll({ queryKey: pendingKycQueryKeys.all });
        for (const query of allPendingQueries) {
          queryClient.setQueryData<PendingKycRecord[]>(query.queryKey, (current) => {
            if (!current) return current;
            return current.filter((record) => record.id !== kycId);
          });
        }
      }

      toast.success("Step updated");
    },
    onError: (error) => {
      const apiError = ErrorHandler.parseApiError(error);
      toast.error("Update failed", {
        description: ErrorHandler.getUserMessage(apiError),
      });
    },
    onSettled: () => {
      // Only invalidate pending list, not the detail (we already updated it optimistically)
      queryClient.invalidateQueries({ queryKey: pendingKycQueryKeys.all, refetchType: "all" });
    },
  });
}
