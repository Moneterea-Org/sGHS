import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";

import { mintService, MintRequest } from "@/services/mint.service";

interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export function useMint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MintRequest) => mintService.mint(data),
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["balances"] });
      queryClient.invalidateQueries({ queryKey: ["transaction-history"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      const message = error.response?.data.message ?? "Failed to mint tokens";
      toast.error(message);
    },
  });
}

