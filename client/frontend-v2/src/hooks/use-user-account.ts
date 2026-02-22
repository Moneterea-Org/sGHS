import { useQuery } from "@tanstack/react-query";
import { userAccountService } from "@/services/user-account.service";
import { UsersResponseDto } from "@/types/users";

// Centralized query keys
export const userAccountQueryKeys = {
  all: ["user-account"] as const,
  account: () => [...userAccountQueryKeys.all, "details"] as const,
};

/**
 * Hook to fetch the authenticated user's account information
 * This includes personal details, fiat accounts, KYC status, etc.
 *
 * @param initialData - Optional initial data for SSR or optimistic UI
 * @returns Query result with user account data
 */
export function useUserAccount(initialData?: UsersResponseDto) {
  return useQuery<UsersResponseDto>({
    queryKey: userAccountQueryKeys.account(),
    queryFn: () => userAccountService.getAccount(),
    initialData: initialData ?? undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes - account data is relatively static
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    refetchOnWindowFocus: false, // Don't refetch on window focus
    retry: 3, // Retry failed requests up to 3 times
  });
}
