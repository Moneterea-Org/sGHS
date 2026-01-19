import { type NextRequest } from "next/server";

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
}
