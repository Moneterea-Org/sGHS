import { cookies } from "next/headers";
import {
  RoleResponseDto,
  PermissionResponseDto,
} from "@/types/access-control";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching access control data
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const accessControlServerService = {
  /**
   * Get all roles (server-side)
   */
  getAllRoles: async (): Promise<RoleResponseDto[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/access/roles`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch roles: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get all permissions (server-side)
   */
  getAllPermissions: async (): Promise<PermissionResponseDto[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/access/permissions`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch permissions: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get all user assignments (server-side)
   */
  getUserAssignments: async (): Promise<any[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(
      `${API_BASE_URL}/access/user-assignments`,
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
        `Failed to fetch user assignments: ${response.statusText}`
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get role by ID (server-side)
   */
  getRoleById: async (id: string): Promise<RoleResponseDto | null> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/access/roles/${id}`, {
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
      throw new Error(`Failed to fetch role: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  },
};

