"use client";

import * as React from "react";
import dynamic from "next/dynamic";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Create a client with optimized caching and persistent cache support
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes default (can be overridden per query)
      gcTime: 1000 * 60 * 60, // 60 minutes - keep data in cache longer for route-level caching
      refetchOnWindowFocus: false, // Don't refetch on window focus by default
      refetchOnMount: false, // Don't refetch on mount if data is fresh (for route caching)
      retry: 1, // Retry once on failure
      // Enable structural sharing for better performance
      structuralSharing: true,
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
    },
  },
});

// Lazy load React Query DevTools (dev only) - reduces production bundle size
const ReactQueryDevtools = dynamic(
  () =>
    import("@tanstack/react-query-devtools").then((mod) => ({
      default: mod.ReactQueryDevtools,
    })),
  {
    ssr: false,
    // Only load in development
    ...(process.env.NODE_ENV === "production" ? { loading: () => null } : {}),
  }
);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
