import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

import axios from "axios";

/**
 * Server-side axios instance (NO interceptors, NO withCredentials)
 * @deprecated Use serverFetch instead for better caching support
 */
export const serverApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Server-side fetch helper with Next.js caching support
 * Replaces serverApi (axios) for better performance through Next.js fetch caching
 * 
 * @param endpoint - API endpoint (e.g., "/users/balances")
 * @param options - Fetch options including cache configuration
 * @returns Promise with response data
 */
export async function serverFetch<T = any>(
  endpoint: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    body?: any;
    headers?: Record<string, string>;
    cache?: RequestCache | { revalidate?: number };
    next?: { revalidate?: number };
  } = {}
): Promise<T> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("_sghs_userId")?.value;
  
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not set");
  }

  const url = `${apiUrl}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Add session cookie if available
  if (sessionId) {
    headers.Cookie = `_sghs_userId=${sessionId}`;
  }

  // Handle cache configuration
  let fetchOptions: RequestInit = {
    method: options.method || "GET",
    headers,
    credentials: "include",
  };

  // Add body for non-GET requests
  if (options.body && options.method !== "GET") {
    fetchOptions.body = JSON.stringify(options.body);
  }

  // Handle cache configuration
  // If cache is an object with revalidate, use Next.js fetch caching
  if (typeof options.cache === "object" && options.cache.revalidate !== undefined) {
    fetchOptions.next = { revalidate: options.cache.revalidate };
  } else if (options.next?.revalidate !== undefined) {
    fetchOptions.next = { revalidate: options.next.revalidate };
  } else if (options.cache === "no-store") {
    fetchOptions.cache = "no-store";
  } else if (options.cache === "force-cache") {
    fetchOptions.cache = "force-cache";
  }

  const response = await fetch(url, fetchOptions);

  if (!response.ok) {
    // Handle errors similar to axios
    const errorText = await response.text();
    let errorData: any;
    try {
      errorData = JSON.parse(errorText);
    } catch {
      errorData = { message: errorText || response.statusText };
    }

    const error: any = new Error(errorData.message || `HTTP ${response.status}`);
    error.status = response.status;
    error.statusText = response.statusText;
    error.data = errorData;
    throw error;
  }

  return response.json();
}

/**
 * Require authentication on server-side
 * Redirects to login if no token
 */
export async function requireAuth() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("_sghs_userId")?.value;

  if (!sessionId) {
    redirect("/auth/login");
  }

  return sessionId;
}

/**
 * Get authenticated user on server-side
 * Returns null if not authenticated
 * 
 * Uses Next.js fetch with caching for faster page loads.
 * User data is cached for 30 seconds to reduce API calls.
 * Client-side React Query will handle real-time updates.
 */
export async function getAuthUser() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("_sghs_userId")?.value;

  if (!sessionId) {
    return null;
  }

  try {
    // Use serverFetch with caching instead of axios
    // Cache for 30 seconds - user data rarely changes, and client-side will handle updates
    const user = await serverFetch<any>("/auth/me", {
      next: { revalidate: 30 }, // Cache for 30 seconds
      });

    return user;
    } catch (error: any) {
    // Handle different error types
    const status = error.status;
        
        if (status === 401) {
          // Unauthorized - session is invalid or expired
          console.warn(
            "[getAuthUser] Session invalid (401). User will need to re-authenticate."
          );
          return null;
        } else if (status === 500) {
      // Server error - let client-side handle retry (no server-side retry)
            console.warn(
        "[getAuthUser] Backend error (500). Client-side will handle retry.",
              {
          message: error.data?.message || error.message,
              }
            );
            return null;
    } else if (status) {
          // Other errors (403, 404, etc.) - don't retry
          console.error(
        "[getAuthUser] Error fetching user:",
            {
              status,
          message: error.data?.message || error.message,
            }
          );
          return null;
        }

    // Other network errors
    console.error("[getAuthUser] Network error:", error.message);
        return null;
      }
}

/**
 * Check if user is authenticated (server-side)
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await getAuthUser();
  return user !== null;
}

/**
 * Edge middleware for authentication
 * Works with Next.js middleware (Edge runtime)
 */
export async function authMiddleware(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  // Get session ID from cookies (backend sets _sghs_userId)
  const sessionId = req.cookies.get("_sghs_userId")?.value;

  // Protected routes - require authentication
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/platform")) {
    if (!sessionId) {
      // Redirect to login if not authenticated
      const loginUrl = new URL("/auth/login", req.url);
      // Preserve the original URL for redirect after login
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check KYC status for platform routes
    if (pathname.startsWith("/platform")) {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        const response = await fetch(`${apiUrl}/auth/me`, {
          headers: {
            Cookie: `_sghs_userId=${sessionId}`,
          },
        });

        // If session is invalid (401), redirect to login
        if (response.status === 401) {
          const loginUrl = new URL("/auth/login", req.url);
          loginUrl.searchParams.set("redirect", pathname);
          return NextResponse.redirect(loginUrl);
        }

        if (response.ok) {
          const user = await response.json();

          console.log("user", user);
          console.log("user.kycStatus", user.kycStatus);

          const kycStatus = user.kycStatus?.toUpperCase();
          const isKycPage = pathname.startsWith("/platform/kyc");
          const isFiatAccountsPage = pathname.startsWith("/platform/deposit/fiat-accounts");

          // If user is VERIFIED/APPROVED and trying to access KYC pages, redirect to dashboard
          if ((kycStatus === "VERIFIED" || kycStatus === "APPROVED") && isKycPage) {
            const dashboardUrl = new URL("/platform/dashboard", req.url);
            return NextResponse.redirect(dashboardUrl);
          }

          // If user is NOT on KYC pages, check if they need to complete KYC
          if (!isKycPage) {
            // Redirect to KYC form if status is PENDING or null/undefined
            if (!kycStatus || kycStatus === "PENDING") {
              const kycUrl = new URL("/platform/kyc", req.url);
              return NextResponse.redirect(kycUrl);
            }

            // Redirect to KYC verification if status is IN_PROGRESS
            if (kycStatus === "IN_PROGRESS") {
              const verificationUrl = new URL("/platform/kyc/verification", req.url);
              return NextResponse.redirect(verificationUrl);
            }

            // Check if user has fiat accounts (only after KYC is VERIFIED/APPROVED)
            // Skip this check if user is already on fiat-accounts page
            if ((kycStatus === "VERIFIED" || kycStatus === "APPROVED") && !isFiatAccountsPage) {
              const fiatAccounts = user.fiatAccounts;
              // Check if fiatAccounts exists and has at least one account
              const hasFiatAccounts = Array.isArray(fiatAccounts) && fiatAccounts.length > 0;

              if (!hasFiatAccounts) {
                const fiatAccountsUrl = new URL("/platform/deposit/fiat-accounts", req.url);
                return NextResponse.redirect(fiatAccountsUrl);
              }
            }
          }
        }
      } catch (error) {
        // If we can't fetch user, allow request to proceed
        // The layout or page will handle the error
        console.error("Failed to check KYC status in middleware:", error);
      }
    }
  }

  // Login page - redirect to dashboard if already authenticated
  if (pathname === "/auth/login" && sessionId) {
    // Validate session before redirecting to dashboard
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/auth/me`, {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
      });

      // Only redirect if session is valid
      if (response.ok) {
        const dashboardUrl = new URL("/platform/dashboard", req.url);
        return NextResponse.redirect(dashboardUrl);
      }
      // If session is invalid (401), allow login page to load
    } catch (error) {
      // If validation fails, allow login page to load
      console.error("Failed to validate session on login page:", error);
    }
  }

  // Allow the request to proceed
  return NextResponse.next();
}