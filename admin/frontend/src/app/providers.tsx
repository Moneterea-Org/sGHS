"use client";

import * as React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";

// Lazy load React Query Devtools (dev only, ~50KB)
const ReactQueryDevtools = dynamic(
  () =>
    import("@tanstack/react-query-devtools").then((mod) => ({
      default: mod.ReactQueryDevtools,
    })),
  {
    ssr: false,
    // Only load in development
    ...(process.env.NODE_ENV === "production" && { loading: () => null }),
  }
);

// Create a client with optimized caching configuration for route-level caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Default staleTime: 1 minute (data is fresh for 1 minute)
      staleTime: 1000 * 60 * 1,
      // Garbage collection time: 60 minutes (keep route data in cache longer for instant navigation)
      // This allows users to navigate back to previous pages instantly
      gcTime: 1000 * 60 * 60,
      // Don't refetch on window focus by default (reduce unnecessary requests)
      refetchOnWindowFocus: false,
      // Don't refetch on reconnect by default
      refetchOnReconnect: false,
      // Retry failed requests once
      retry: 1,
      // Retry delay: 1 second
      retryDelay: 1000,
    },
  },
});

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
