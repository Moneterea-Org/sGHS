"use client";

import { ReactNode } from "react";
import { useRequireAuth } from "@/hooks/use-auth";

interface LayoutAuthWrapperProps {
  children: ReactNode;
}

/**
 * Client-side auth wrapper - bare minimum
 * Just checks auth and redirects if needed
 */
export function LayoutAuthWrapper({ children }: LayoutAuthWrapperProps) {
  // This will redirect to login if not authenticated
  useRequireAuth();

  return <>{children}</>;
}

