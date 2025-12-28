"use client";

import { ReactNode } from "react";
import { useRequireAuth } from "@/hooks/use-auth";

interface LayoutAuthWrapperProps {
  children: ReactNode;
}

/**
 * Client-side auth wrapper for the platform layout
 * This handles authentication checks that can't be done server-side
 * (e.g., cross-domain cookies that aren't accessible in Next.js SSR)
 */
export function LayoutAuthWrapper({ children }: LayoutAuthWrapperProps) {
  // This hook will redirect to login if not authenticated
  // It checks the cookie client-side where cross-domain cookies are accessible
  useRequireAuth();

  return <>{children}</>;
}

