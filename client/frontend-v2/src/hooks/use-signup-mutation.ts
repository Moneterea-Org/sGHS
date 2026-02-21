// hooks/use-signup-mutation.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi, type SignupRequest } from "@/lib/api/auth";
import { ErrorHandler } from "@/lib/errors/handler";

export function useSignupMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: SignupRequest) => {
      const response = await authApi.signup(data);
      return response;
    },
    onSuccess: () => {
      toast.success("Account created successfully!", {
        description: "Please check your email to verify your account.",
      });
      // Small delay to ensure button stays disabled during redirect
      setTimeout(() => {
        router.push("/auth/register/success");
      }, 100);
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "signup" });
    },
  });
}


