import { cookies } from "next/headers";

import { EmailTemplateResponse } from "./mail.service";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/**
 * Server-side service for fetching email templates
 * This runs in Server Components and uses cookies for authentication
 */
export const mailServerService = {
  /**
   * Get all email templates (server-side)
   */
  getAll: async (): Promise<EmailTemplateResponse[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/mail/templates`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      if (response.status === 401) {
        return [];
      }
      throw new Error(
        `Failed to fetch email templates: ${response.statusText}`,
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * Get email template by ID (server-side)
   */
  getById: async (id: string): Promise<EmailTemplateResponse> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/mail/templates/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch email template: ${response.statusText}`);
    }

    return response.json();
  },
};
