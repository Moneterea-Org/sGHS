import { cookies } from "next/headers";
import { DashboardData } from "@/types/dashboard";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching dashboard data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const dashboardServerService = {
    /**
     * Get dashboard data (server-side)
     */
    getDashboardData: async (): Promise<DashboardData> => {
        const cookieStore = await cookies();
        const cookieHeader = cookieStore
            .getAll()
            .map((cookie) => `${cookie.name}=${cookie.value}`)
            .join("; ");

        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Cookie: cookieHeader,
            },
            next: CACHE_CONFIG.DASHBOARD, // Cache for 30 seconds
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error("Unauthorized - Please log in again");
            }
            throw new Error(`Failed to fetch dashboard data: ${response.statusText}`);
        }

        return response.json();
    },
};
