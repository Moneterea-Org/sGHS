"use client";

import { useSessionRefresh } from "@/hooks/use-auth";

/**
 * Client component that handles proactive session refresh
 * This keeps the session alive by refreshing it periodically
 */
export function SessionRefreshProvider() {
  useSessionRefresh();
  return null; // This component doesn't render anything
}

