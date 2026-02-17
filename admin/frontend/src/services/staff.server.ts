import { cookies } from "next/headers";
import { StaffListItem, Staff, AuditLog, RecentActivity } from "@/types/staff";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching staff data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const staffServerService = {
  /**
   * Get all staff members (server-side)
   */
  getAllStaff: async (): Promise<StaffListItem[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/staff`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch staff: ${response.statusText}`);
    }

    const data = await response.json();

    // Handle API response format - could be array or object with data property
    if (Array.isArray(data)) {
      return data;
    }

    // If it's an object with a data property
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    }

    // If it's an object with staff property
    if (data.staff && Array.isArray(data.staff)) {
      return data.staff;
    }

    // Default to empty array if format is unexpected
    return [];
  },

  /**
   * Get staff details by ID (server-side)
   */
  getStaffById: async (id: string): Promise<Staff | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/staff/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch staff details: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  },

  /**
   * Get staff audit logs (server-side)
   */
  getStaffAuditLogs: async (staffId: string): Promise<AuditLog[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/audit-logs/staff/${staffId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.LISTS, // Cache for 1 minute
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch staff audit logs: ${response.statusText}`
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get staff activity logs (server-side)
   */
  getStaffActivityLogs: async (staffId: string): Promise<RecentActivity[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/audit-logs/staff/${staffId}/activity-logs`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: CACHE_CONFIG.LISTS, // Cache for 1 minute
      }
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch staff activity logs: ${response.statusText}`
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },
};

