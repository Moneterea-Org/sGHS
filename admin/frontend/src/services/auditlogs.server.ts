import { cookies } from "next/headers";
import { AuditLogPayload } from "@/types/auditlogs";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching audit logs
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const auditlogsServerService = {
  /**
   * Get all audit logs (server-side)
   */
  getAllAuditLogs: async (): Promise<AuditLogPayload[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/audit-logs`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute // Always fetch fresh data
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch audit logs: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Get staff member audit logs (server-side)
   */
  getAuditLogs: async (staffId: string): Promise<AuditLogPayload[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/audit-logs/staff/${staffId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch staff audit logs: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Get detailed audit log by ID (server-side)
   */
  getDetailedAuditLog: async (logId: string) => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/audit-logs/${logId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch audit log details: ${response.statusText}`);
    }

    return response.json();
  },
};

