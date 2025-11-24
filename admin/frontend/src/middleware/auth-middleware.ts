import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import axios from "axios";

/**
 * Server-side axios instance (NO interceptors, NO withCredentials)
 */
const serverApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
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

  try {
    const response = await serverApi.get("/auth/me", {
      headers: {
        Authorization: `Bearer ${sghsStaffId}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Failed to fetch user:", error);

    // If token is invalid, clear cookies
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      cookieStore.delete("_sghs_staffId");
    }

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
