// hooks/use-mint.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { mintsApi, type InitiateMintRequest } from "@/lib/api/mints";
import { ErrorHandler } from "@/lib/errors/handler";

export function useMint() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: InitiateMintRequest) => mintsApi.mint(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["balances"] });
      queryClient.invalidateQueries({ queryKey: ["mints"] });
      toast.success("Mint initiated successfully");
      router.push("/platform/mint/success");
    },
    onError: (error: unknown) => {
      const apiError = ErrorHandler.parseApiError(error);
      const userMessage = ErrorHandler.getUserMessage(apiError);
      toast.error(userMessage);
      ErrorHandler.logError(apiError, { action: "mint_tokens" });
      if (apiError.statusCode === 0 || apiError.statusCode >= 500) {
        router.push("/platform/mint/failed");
      }
    },
  });
}
