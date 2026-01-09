import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

import axios from "axios";

/**
 * Server-side axios instance (NO interceptors, NO withCredentials)
 */
export const serverApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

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
 * Note: This function handles 500 errors gracefully as they may be transient
 * database issues during session extension. The client-side will handle retries.
 */
export async function getAuthUser() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("_sghs_userId")?.value;

  if (!sessionId) {
    return null;
  }

  // Retry logic for transient errors (500s, timeouts)
  const MAX_RETRIES = 1; // Reduced retries since we're increasing timeout
  const REQUEST_TIMEOUT = 15000; // 15 seconds - backend session validation can be slow

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Session-based auth - manually send cookie header on server-side
      // The backend SessionStrategy will validate and extend the session
      const response = await serverApi.get("/auth/me", {
        headers: {
          Cookie: `_sghs_userId=${sessionId}`,
        },
        // Increased timeout - backend session validation + database queries can be slow
        timeout: REQUEST_TIMEOUT,
      });

      return response.data;
    } catch (error: any) {
      // Check for timeout errors first (they may not have a response status)
      const isTimeout = 
        error.code === 'ECONNABORTED' || 
        error.message?.includes('timeout') ||
        error.message?.includes('exceeded');
      
      if (isTimeout) {
        // Timeout errors - backend is slow, retry once
        if (attempt < MAX_RETRIES) {
          const delay = 1000; // 1 second delay before retry
          console.warn(
            `[getAuthUser] Request timeout on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Backend may be slow. Retrying in ${delay}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue; // Retry
        } else {
          // Timeout after retries - backend is too slow or unresponsive
          console.error(
            "[getAuthUser] Request timeout after retries. Backend may be experiencing high load.",
            { timeout: REQUEST_TIMEOUT, error: error.message }
          );
          // Return null to allow page to render - client-side will handle retries
          return null;
        }
      }
      
      // Handle different error types appropriately
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const statusText = error.response?.statusText;
        
        if (status === 401) {
          // Unauthorized - session is invalid or expired
          // No retry needed, session is definitively dead
          console.warn(
            "[getAuthUser] Session invalid (401). User will need to re-authenticate."
          );
          return null;
        } else if (status === 500) {
          // Server error - likely transient database issue during session extension
          // Retry with exponential backoff
          if (attempt < MAX_RETRIES) {
            const delay = Math.pow(2, attempt) * 100; // 100ms, 200ms
            console.warn(
              `[getAuthUser] Backend error (500) on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Retrying in ${delay}ms...`,
              {
                message: error.response?.data?.message || error.message,
              }
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue; // Retry
          } else {
            // Max retries reached
            console.error(
              "[getAuthUser] Backend error (500) - max retries reached. Returning null.",
              {
                message: error.response?.data?.message || error.message,
                status,
                statusText,
              }
            );
            // Return null to allow page to render - client-side will handle retries
            return null;
          }
        } else {
          // Other errors (403, 404, etc.) - don't retry
          console.error(
            "[getAuthUser] Unexpected error fetching user:",
            {
              status,
              statusText,
              message: error.response?.data?.message || error.message,
            }
          );
          return null;
        }
      }

      // Other network errors (not timeouts - those are handled above)
      if (attempt < MAX_RETRIES) {
        const delay = Math.pow(2, attempt) * 100;
        console.warn(
          `[getAuthUser] Network error on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Retrying in ${delay}ms...`,
          error.message
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue; // Retry
      } else {
        console.error("[getAuthUser] Network or unknown error after retries:", error);
        return null;
      }
    }
  }

  // Should never reach here, but just in case
  return null;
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