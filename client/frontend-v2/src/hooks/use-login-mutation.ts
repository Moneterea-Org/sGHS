// hooks/use-login-mutation.ts
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi, type LoginRequest, type LoginResponse } from "@/lib/api/auth";
import { useAuthStore } from "@/stores/auth-stores";
import { ErrorHandler } from "@/lib/errors/handler";

export function useLoginMutation() {
  const router = useRouter();
  const { setUser, setError, setMfaTempToken } = useAuthStore();

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const response = await authApi.login(credentials);
      return response;
    },
    onSuccess: async (response) => {
      // Check if MFA is required
      if ("requiresMfa" in response && response.requiresMfa) {
        setMfaTempToken(response.tempToken);
        toast.info("MFA Required", {
          description: "Please enter your MFA code to continue.",
        });
        // Small delay to ensure button stays disabled during redirect
        await new Promise((resolve) => setTimeout(resolve, 100));
        router.push("/mfa/verify");
        return;
      }

      // Regular login success
      if ("user" in response && response.user) {
        const loginResponse = response as LoginResponse;
        setUser(loginResponse.user);
        toast.success("Login Successful", {
          description: `Welcome back, ${loginResponse.user.fullName || loginResponse.user.email}!`,
        });
        // Small delay to ensure button stays disabled during redirect
        await new Promise((resolve) => setTimeout(resolve, 100));
        router.push("/platform/dashboard");
      }
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      setError(userMessage);
      ErrorHandler.logError(apiError, { action: "login" });
    },
  });
}

