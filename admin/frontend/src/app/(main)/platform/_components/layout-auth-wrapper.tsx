"use client";

import { ReactNode } from "react";
import { useRequireAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

interface LayoutAuthWrapperProps {
  children: ReactNode;
}

/**
 * Client-side auth wrapper for the platform layout
 * This handles authentication checks that can't be done server-side
 * (e.g., cross-domain cookies that aren't accessible in Next.js SSR)
 * Blocks rendering until authentication is verified
 */
export function LayoutAuthWrapper({ children }: LayoutAuthWrapperProps) {
  // This hook will redirect to login if not authenticated
  // It checks the cookie client-side where cross-domain cookies are accessible
  const { staff, isLoading } = useRequireAuth();

  // Show loading state while verifying auth
  if (isLoading || !staff) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // Only render children if authenticated
  return <>{children}</>;
}

