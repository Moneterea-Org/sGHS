import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/middleware/session-validator";
import { addSecurityHeaders } from "@/lib/middleware/security-headers";
import { logMiddlewareActivity } from "@/lib/middleware/logger";

/* ============================================================================
   ROUTE DEFINITIONS (optimized with Sets for O(1) lookup)
============================================================================ */

const AUTH_ROUTES = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/verify-account",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

const PUBLIC_ROUTES = new Set(["/", "/unauthorized"]);

/* ============================================================================
   OPTIMIZED HELPERS
============================================================================ */

// O(1) exact match check using Set
const isExactMatch = (pathname: string, routes: Set<string>) => routes.has(pathname);

// Combined check: exact match OR prefix match
const matchesRoute = (pathname: string, routes: Set<string>) => {
  if (routes.has(pathname)) return true;
  // Check if any route is a prefix of pathname
  for (const route of routes) {
    if (pathname.startsWith(route + "/")) return true;
  }
  return false;
};

// Fast public asset check with early returns
const isPublicAsset = (pathname: string) => {
  const firstChar = pathname[0];
  if (firstChar === "/") {
    const secondChar = pathname[1];
    if (secondChar === "_") return true; // /_next
    if (secondChar === "a" && pathname.startsWith("/api")) return true;
    if (secondChar === "f" && pathname === "/favicon.ico") return true;
  }
  
  // Extension check only if needed
  const lastDot = pathname.lastIndexOf(".");
  if (lastDot === -1) return false;
  
  const ext = pathname.slice(lastDot + 1);
  return ext === "png" || ext === "jpg" || ext === "jpeg" || 
         ext === "gif" || ext === "svg" || ext === "webp" || 
         ext === "ico" || ext === "css" || ext === "js" || 
         ext === "woff" || ext === "woff2" || ext === "ttf";
};

/* ============================================================================
   MIDDLEWARE
============================================================================ */

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  /* ------------------------------------------------------------------------
     1️⃣ HARD EXIT — static / api / assets (most common, check first)
  ------------------------------------------------------------------------ */
  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  /* ------------------------------------------------------------------------
     2️⃣ HARD EXIT — AUTH ROUTES (NO REDIRECTS EVER)
  ------------------------------------------------------------------------ */
  if (matchesRoute(pathname, AUTH_ROUTES)) {
    return addSecurityHeaders(NextResponse.next());
  }

  /* ------------------------------------------------------------------------
     3️⃣ HARD EXIT — PUBLIC ROUTES
  ------------------------------------------------------------------------ */
  if (isExactMatch(pathname, PUBLIC_ROUTES)) {
    return addSecurityHeaders(NextResponse.next());
  }

  /* ------------------------------------------------------------------------
     4️⃣ READ AUTH STATE (cache cookie lookups)
  ------------------------------------------------------------------------ */
  const cookies = request.cookies;
  const hasSession = !!cookies.get("_sghs_staffId")?.value;

  /* ------------------------------------------------------------------------
     5️⃣ AUTH REQUIRED (single redirect point)
  ------------------------------------------------------------------------ */
  if (!hasSession) {
    logMiddlewareActivity(request, "AUTH_REQUIRED", { from: pathname });

    const loginUrl = new URL("/auth/login", request.url);

    if (pathname !== "/" && pathname[1] !== "a") { // fast check for /auth
      loginUrl.searchParams.set("callbackUrl", pathname);
    }

    return addSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  /* ------------------------------------------------------------------------
     6️⃣ SESSION VALIDATION
  ------------------------------------------------------------------------ */
  const user = await validateSession(request);

  if (!user) {
    logMiddlewareActivity(request, "SESSION_EXPIRED");

    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("reason", "session_expired");

    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete("_sghs_staffId");

    return addSecurityHeaders(res);
  }

  /* ------------------------------------------------------------------------
     7️⃣ PASS THROUGH (authenticated)
  ------------------------------------------------------------------------ */
  const res = NextResponse.next();
  res.headers.set("x-staff-id", user.id);
  res.headers.set("x-staff-email", user.email);
  res.headers.set("x-staff-role", user.role);
  res.headers.set("x-staff-role-type", user.roleType);

  return addSecurityHeaders(res);
}

/* ============================================================================
   MATCHER
============================================================================ */

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
