// hooks/use-kyc.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { kycApi, type KycSubmitResponse } from "@/lib/api/kyc";
import { ErrorHandler } from "@/lib/errors/handler";

export const kycQueryKeys = {
  details: () => ["kyc", "details"] as const,
};

export function useKycDetails(
  initialData?: any,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: kycQueryKeys.details(),
    queryFn: () => kycApi.getKycDetails(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
    retry: false, // Don't retry - 404 is expected for new users
    retryOnMount: false,
  });
}

export function useSubmitKyc() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await kycApi.submitKyc(formData);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kycQueryKeys.details() });
      toast.success("KYC Application Submitted", {
        description: "Your KYC application has been submitted successfully. We'll review it shortly.",
      });
      // Redirect to dashboard or KYC status page
      setTimeout(() => {
        router.push("/platform/dashboard");
      }, 2000);
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error("Submission Failed", {
        description: userMessage,
      });
      ErrorHandler.logError(apiError, { action: "submit_kyc" });
    },
  });
}

