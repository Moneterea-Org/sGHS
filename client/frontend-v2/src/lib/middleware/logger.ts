
// lib/middleware/logger.ts
import { type NextRequest } from "next/server";

/**
 * Logs middleware activity (use proper logging service in production)
 */
export function logMiddlewareActivity(
  request: NextRequest,
  action: string,
  details?: Record<string, unknown>
): void {
  if (process.env.NODE_ENV === "development") {
    console.log("[Middleware]", {
      timestamp: new Date().toISOString(),
      action,
      path: request.nextUrl.pathname,
      method: request.method,
      ...details,
    });
  }

  // In production, send to logging service
  // e.g., Datadog, Sentry, CloudWatch, etc.
}