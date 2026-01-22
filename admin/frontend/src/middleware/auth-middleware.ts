import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

async function validateSession(cookieHeader: string): Promise<{
  data: unknown | null;
  status?: number;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/validate`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return { data: null, status: response.status };
    }

    return { data: await response.json(), status: response.status };
  } catch (error) {
    console.error("Failed to validate session:", error);
    return { data: null };
  }
}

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

  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");

  const { data } = await validateSession(cookieHeader);
  if (!data) {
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
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");
    const { data, status } = await validateSession(cookieHeader);

    if (!data && status === 401) {
      cookieStore.delete("_sghs_staffId");
    }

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
