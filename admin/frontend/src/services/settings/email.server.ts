import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EmailSettings } from "@/types/settings/email";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching email & communication settings
 */
export const emailSettingsServerService = {
  /**
   * Get email settings (server-side)
   * Backend endpoint: GET /api/settings/email
   */
  getSettings: async (): Promise<EmailSettings> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/settings/email`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.SETTINGS, // Cache for 5 minutes
    });

    if (!response.ok) {
      if (response.status === 401) {
        console.warn("Unauthorized access to email settings (server-side). Redirecting to login.");
        redirect("/auth/login");
      }
      throw new Error(`Failed to fetch email settings: ${response.statusText}`);
    }

    return await response.json();
  },
};

