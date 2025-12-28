import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Require authentication on server-side
 * For cross-domain cookies (sameSite: 'none'), Next.js SSR does NOT have access
 * to cookies in the cookie store. The cookie exists in the browser but Next.js
 * server-side can't see it. We need to be lenient here and let client-side handle auth.
 * 
 * This function will:
 * 1. If cookie is in store, verify with backend - redirect only if backend says 401
 * 2. If cookie is NOT in store (common with cross-domain), don't redirect - let client handle it
 * 3. This prevents false redirects when cookie exists but isn't accessible in SSR
 */
export async function requireAuth() {
  const cookieStore = await cookies();
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  // If cookie is NOT in store (common with cross-domain cookies),
  // don't redirect - let client-side handle the auth check
  // The cookie exists in the browser, client-side will see it
  if (!sghsStaffId) {
    // Don't redirect - let the page render and client-side will handle auth
    // This is necessary because cross-domain cookies aren't accessible in Next.js SSR
    return null;
  }

  // If we DO see the cookie in the store, verify it with the backend
  try {
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    // If backend explicitly says session is invalid (401), redirect
    if (response.status === 401) {
      redirect("/auth/login");
    }

    // If response is OK, session is valid
    if (response.ok) {
      return sghsStaffId;
    }

    // Other errors - don't redirect, let client handle it
    return sghsStaffId;
  } catch (error) {
    // Network error - don't redirect, let client-side handle it
    // This prevents false redirects due to temporary network issues
    return sghsStaffId;
  }
}

/**
 * Get authenticated user on server-side
 * Returns null if not authenticated
 * Uses native fetch which properly handles cookies from Next.js cookie store
 */
export async function getAuthUser() {
  const cookieStore = await cookies();
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  if (!sghsStaffId) {
    return null;
  }

  try {
    // Build cookie header from Next.js cookie store
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Session is invalid - but don't delete cookie here
        // The backend will handle cookie clearing on logout
        // Deleting here can cause issues with cross-domain cookies
        return null;
      }
      throw new Error(`Failed to fetch user: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch user:", error);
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
