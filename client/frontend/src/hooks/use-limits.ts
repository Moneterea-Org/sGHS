import { useQuery } from "@tanstack/react-query";
import { limitsService, UserLimits } from "@/services/limits.service";

// Centralized query keys
const limitsQueryKeys = {
  all: ["limits"] as const,
  user: () => [...limitsQueryKeys.all, "user"] as const,
};

// Get user limits (semi-static data - updates occasionally)
export function useLimits(initialData?: UserLimits | null) {
  return useQuery<UserLimits>({
    queryKey: limitsQueryKeys.user(),
    queryFn: () => limitsService.getLimits(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes - semi-static data
    gcTime: 1000 * 60 * 60, // 60 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
}

