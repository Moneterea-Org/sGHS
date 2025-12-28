import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Require authentication on server-side
 * Always verifies authentication with the backend, even if cookie isn't in Next.js cookie store.
 * For cross-domain cookies, we build the cookie header from all cookies and verify with backend.
 * 
 * This function will:
 * 1. Always attempt to verify with backend using all available cookies
 * 2. Redirect to login if backend returns 401 (unauthorized)
 * 3. Redirect to login if no cookies are available at all
 * 4. Only allow access if backend confirms valid session
 */
export async function requireAuth() {
  const cookieStore = await cookies();
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  // If no cookie at all, redirect immediately
  if (!sghsStaffId) {
    redirect("/auth/login");
  }

  // Always verify with backend, even if cookie is in store
  // This ensures the session is still valid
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

    // If backend says session is invalid (401), redirect to login
    if (response.status === 401 || !response.ok) {
      redirect("/auth/login");
    }

    // Session is valid
    return sghsStaffId;
  } catch (error) {
    // Network error or other error - redirect to login for security
    // We err on the side of security: if we can't verify, don't allow access
    console.error("Failed to verify authentication:", error);
    redirect("/auth/login");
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
