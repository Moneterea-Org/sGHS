// hooks/use-initiate-deposit.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { depositsApi, type InitiateDepositRequest } from "@/lib/api/deposits";
import { ErrorHandler } from "@/lib/errors/handler";

export interface UseInitiateDepositOptions {
  /** When false, do not redirect to deposit success page (e.g. when used inside mint flow). */
  redirectOnSuccess?: boolean;
  /** Called after a successful deposit when redirectOnSuccess is false. */
  onSuccessNoRedirect?: () => void;
}

export function useInitiateDeposit(options: UseInitiateDepositOptions = {}) {
  const { redirectOnSuccess = true, onSuccessNoRedirect } = options;
  const router = useRouter();

  return useMutation({
    mutationFn: (data: InitiateDepositRequest) => depositsApi.initiate(data),
    onSuccess: () => {
      toast.success("Deposit initiated successfully");
      if (redirectOnSuccess) {
        router.push("/platform/deposit/success");
      } else {
        onSuccessNoRedirect?.();
      }
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
    },
  });
}
