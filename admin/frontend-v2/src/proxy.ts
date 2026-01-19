import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/middleware/session-validator";
import { addSecurityHeaders } from "@/lib/middleware/security-headers";
import { logMiddlewareActivity } from "@/lib/middleware/logger";

/* ============================================================================
   ROUTE DEFINITIONS (optimized with Sets for O(1) lookup)
============================================================================ */

const PUBLIC_ROUTES = new Set(["/", "/unauthorized"]);
const AUTH_PREFIXES = ["/auth"];

/* ============================================================================
   OPTIMIZED HELPERS
============================================================================ */

const isPublicRoute = (pathname: string) => PUBLIC_ROUTES.has(pathname);

const hasPrefixIn = (pathname: string, prefixes: string[]) => {
  for (let i = 0; i < prefixes.length; i++) {
    if (pathname.startsWith(prefixes[i])) return true;
  }
  return false;
};

const isPublicAsset = (pathname: string) => {
  const firstChar = pathname[0];
  if (firstChar === "/") {
    const secondChar = pathname[1];
    if (secondChar === "_") return true; // /_next
    if (secondChar === "a" && pathname.startsWith("/api")) return true;
    if (secondChar === "f" && pathname === "/favicon.ico") return true;
  }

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
     1️⃣ HARD EXIT — static / api / assets
  ------------------------------------------------------------------------ */
  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  /* ------------------------------------------------------------------------
     2️⃣ HARD EXIT — PUBLIC + AUTH ROUTES
  ------------------------------------------------------------------------ */
  if (isPublicRoute(pathname) || hasPrefixIn(pathname, AUTH_PREFIXES)) {
    return addSecurityHeaders(NextResponse.next());
  }

  /* ------------------------------------------------------------------------
     3️⃣ READ AUTH STATE
  ------------------------------------------------------------------------ */
  const cookies = request.cookies;
  const hasSession = !!cookies.get("_sghs_staffId")?.value;

  /* ------------------------------------------------------------------------
     4️⃣ AUTH REQUIRED
  ------------------------------------------------------------------------ */
  if (!hasSession) {
    logMiddlewareActivity(request, "AUTH_REQUIRED", { from: pathname });

    const loginUrl = new URL("/auth/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("callbackUrl", pathname);
    }

    return addSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  /* ------------------------------------------------------------------------
     5️⃣ SESSION VALIDATION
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
     6️⃣ PASS THROUGH (authenticated)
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
