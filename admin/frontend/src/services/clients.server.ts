import { cookies } from "next/headers";
import { Client } from "@/app/(main)/platform/frontend/clients/_components/schema";
import { ClientDetails } from "@/types/client-details";
import { CACHE_CONFIG } from "@/lib/cache-config";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching clients
 * This runs in Server Components and uses cookies for authentication
 * Uses native fetch which automatically includes cookies from Next.js
 */
export const clientsServerService = {
  /**
   * Get all clients (server-side)
   */
  getAll: async (): Promise<Client[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/clients`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch clients: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get client details by ID (server-side)
   */
  getClientDetails: async (clientId: string): Promise<ClientDetails> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/clients/${clientId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      next: CACHE_CONFIG.LISTS, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch client details: ${response.statusText}`);
    }

    return response.json();
  },
};

