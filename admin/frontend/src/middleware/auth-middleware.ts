import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

import axios from "axios";

// const localhostApiUrl = "http://localhost:8000/api";
const productionApiUrl = "creative-success-production.up.railway.app/api";
/**
 * Server-side axios instance (NO interceptors, NO withCredentials)
 */
const serverApi = axios.create({
  baseURL: productionApiUrl,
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
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  if (!sghsStaffId) {
    redirect("/auth/login");
  }

  return sghsStaffId;
}

/**
 * Get authenticated user on server-side
 * Returns null if not authenticated
 */
export async function getAuthUser() {
  const cookieStore = await cookies();
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  if (!sghsStaffId) {
    return null;
  }

  // Retry logic for transient errors (500s, timeouts)
  const MAX_RETRIES = 1;
  const REQUEST_TIMEOUT = 15000; // 15 seconds

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Session-based auth - manually send cookie header on server-side
      // The backend SessionStrategy will validate and extend the session
      const response = await serverApi.get("/auth/me", {
        headers: {
          Cookie: `_sghs_staffId=${sghsStaffId}`,
        },
        timeout: REQUEST_TIMEOUT,
      });

      return response.data;
    } catch (error: any) {
      // Check for timeout errors first
      const isTimeout = 
        error.code === 'ECONNABORTED' || 
        error.message?.includes('timeout') ||
        error.message?.includes('exceeded');
      
      if (isTimeout) {
        if (attempt < MAX_RETRIES) {
          const delay = 1000;
          console.warn(
            `[getAuthUser] Request timeout on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Retrying in ${delay}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        } else {
          console.error(
            "[getAuthUser] Request timeout after retries. Backend may be experiencing high load.",
            { timeout: REQUEST_TIMEOUT, error: error.message }
          );
          return null;
        }
      }
      
      // Handle different error types
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        
        if (status === 401) {
          // Unauthorized - session is invalid or expired
          console.warn(
            "[getAuthUser] Session invalid (401). User will need to re-authenticate."
          );
          return null;
        } else if (status === 500) {
          // Server error - likely transient database issue
          if (attempt < MAX_RETRIES) {
            const delay = Math.pow(2, attempt) * 100;
            console.warn(
              `[getAuthUser] Backend error (500) on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Retrying in ${delay}ms...`,
              {
                message: error.response?.data?.message || error.message,
              }
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          } else {
            console.error(
              "[getAuthUser] Backend error (500) - max retries reached. Returning null.",
              {
                message: error.response?.data?.message || error.message,
                status,
              }
            );
            return null;
          }
        } else {
          // Other errors (403, 404, etc.) - don't retry
          console.error(
            "[getAuthUser] Unexpected error fetching user:",
            {
              status,
              message: error.response?.data?.message || error.message,
            }
          );
          return null;
        }
      }

      // Other network errors
      if (attempt < MAX_RETRIES) {
        const delay = Math.pow(2, attempt) * 100;
        console.warn(
          `[getAuthUser] Network error on attempt ${attempt + 1}/${MAX_RETRIES + 1}. Retrying in ${delay}ms...`,
          error.message
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      } else {
        console.error("[getAuthUser] Network or unknown error after retries:", error);
        return null;
      }
    }
  }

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

  // Get session ID from cookies (backend sets _sghs_staffId)
  const sessionId = req.cookies.get("_sghs_staffId")?.value;

  // Protected routes - require authentication
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/platform")) {
    if (!sessionId) {
      // Redirect to login if not authenticated
      const loginUrl = new URL("/auth/login", req.url);
      // Preserve the original URL for redirect after login
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Verify session is still valid by calling /auth/me
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/auth/me`, {
        headers: {
          Cookie: `_sghs_staffId=${sessionId}`,
        },
      });

      if (!response.ok && response.status === 401) {
        // Session is invalid - redirect to login
        const loginUrl = new URL("/auth/login", req.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    } catch (error) {
      // Network errors - allow request to proceed
      // The page component will handle the error
      console.error("[Middleware] Failed to verify session:", error);
    }
  }

  // Login page - redirect to dashboard if already authenticated
  if (pathname === "/auth/login" && sessionId) {
    const dashboardUrl = new URL("/platform/dashboard", req.url);
    return NextResponse.redirect(dashboardUrl);
  }

  // Allow the request to proceed
  return NextResponse.next();
}