// lib/api/kyc.server.ts
import { cookies } from "next/headers";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";

/**
 * Server-side function to fetch KYC details
 * Used in server components for initial data loading
 */
export async function getKycDetailsServer() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map((c) => `${c.name}=${c.value}`).join("; ");

    const response = await fetch(`${API_BASE_URL}/kyc/details`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fresh
    });

    if (!response.ok) {
      if (response.status === 404) return null; // No KYC record exists
      if (response.status === 401) return null;
      throw new Error(`Failed to fetch KYC details: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching KYC details:", error);
    return null;
  }
}

