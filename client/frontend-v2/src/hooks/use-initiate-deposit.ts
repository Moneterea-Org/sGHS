// hooks/use-initiate-deposit.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { depositsApi, type InitiateDepositRequest } from "@/lib/api/deposits";
import { ErrorHandler } from "@/lib/errors/handler";

export function useInitiateDeposit() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: InitiateDepositRequest) => depositsApi.initiate(data),
    onSuccess: () => {
      toast.success("Deposit initiated successfully");
      // Navigate to success page
      router.push("/platform/deposit/success");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
    },
  });
}
