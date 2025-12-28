import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Require authentication on server-side
 * Redirects to login if no session cookie or session is invalid
 * For cross-domain cookies (sameSite: 'none'), we verify by calling the backend
 * instead of just checking cookie existence, as cookies might not be accessible in SSR
 */
export async function requireAuth() {
  const cookieStore = await cookies();
  const sghsStaffId = cookieStore.get("_sghs_staffId")?.value;

  // If no cookie at all, redirect immediately
  if (!sghsStaffId) {
    redirect("/auth/login");
  }

  // Verify the session is valid by calling the backend
  // This handles cross-domain cookies that might not be accessible in Next.js cookie store
  // We build the cookie header and send it to the backend for verification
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

    // If backend says session is invalid, redirect to login
    if (!response.ok || response.status === 401) {
      redirect("/auth/login");
    }

    // Session is valid
    return sghsStaffId;
  } catch (error) {
    // If verification fails, redirect to login
    // This could be a network error, but we err on the side of security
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
