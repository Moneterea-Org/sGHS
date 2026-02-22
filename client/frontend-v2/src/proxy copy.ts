import { NextRequest, NextResponse } from "next/server";
import { validateSession } from "@/lib/middleware/session-validator";
import {
  requireKycApproval,
  requireMfaSetup,
} from "@/lib/middleware/route-guards";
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

const MFA_ROUTES = new Set(["/mfa/setup", "/mfa/verify"]);

const KYC_FLOW_ROUTES = new Set([
  "/kyc",
  "/kyc/submit",
  "/kyc/resubmit",
  "/platform/kyc",
  "/platform/kyc/submit",
  "/platform/kyc/resubmit",
  "/platform/kyc/verification",
]);

const KYC_REQUIRED_PREFIXES = ["/platform/deposit", "/platform/mint", "/platform/redeem"];

/* ============================================================================
   OPTIMIZED HELPERS
============================================================================ */

// O(1) exact match check using Set
const isExactMatch = (pathname: string, routes: Set<string>) => routes.has(pathname);

// Fast prefix check with early exit
const hasPrefixIn = (pathname: string, prefixes: string[]) => {
  for (let i = 0; i < prefixes.length; i++) {
    if (pathname.startsWith(prefixes[i])) return true;
  }
  return false;
};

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
     3️⃣ READ AUTH STATE (cache cookie lookups)
  ------------------------------------------------------------------------ */
  const cookies = request.cookies;
  const hasSession = !!cookies.get("_sghs_userId")?.value;
  const hasMfaToken = !!cookies.get("_sghs_mfa_temp")?.value;

  // Pre-compute route checks
  const isMfaRoute = matchesRoute(pathname, MFA_ROUTES);
  const isKycFlowRoute = isExactMatch(pathname, KYC_FLOW_ROUTES);
  const isPlatformRoute = pathname.startsWith("/platform");
  const requiresKyc = hasPrefixIn(pathname, KYC_REQUIRED_PREFIXES);

  /* ------------------------------------------------------------------------
     4️⃣ MFA FLOW
  ------------------------------------------------------------------------ */
  if (isMfaRoute) {
    if (!hasMfaToken && !hasSession) {
      logMiddlewareActivity(request, "MFA_REDIRECT_LOGIN");
      return NextResponse.redirect(new URL("/auth/login", request.url));
    }
    return addSecurityHeaders(NextResponse.next());
  }

  if (hasMfaToken && !hasSession) {
    logMiddlewareActivity(request, "MFA_VERIFY_REQUIRED");
    return NextResponse.redirect(new URL("/mfa/verify", request.url));
  }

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
    res.cookies.delete("_sghs_userId");

    return addSecurityHeaders(res);
  }

  /* ------------------------------------------------------------------------
     7️⃣ MFA SETUP GUARD
  ------------------------------------------------------------------------ */
  const mfaRedirect = requireMfaSetup(request, user);
  if (mfaRedirect) {
    logMiddlewareActivity(request, "MFA_SETUP_REQUIRED");
    return addSecurityHeaders(mfaRedirect);
  }

  /* ------------------------------------------------------------------------
     8️⃣ KYC STATUS REDIRECTS (always enforce based on status)
  ------------------------------------------------------------------------ */
  const normalizedKycStatus = user.kycStatus ? String(user.kycStatus).toUpperCase() : undefined;
  
  // Always redirect IN_PROGRESS to verification page
  if (normalizedKycStatus === "IN_PROGRESS" || normalizedKycStatus === "UNDER_REVIEW") {
    if (pathname !== "/platform/kyc/verification" && pathname !== "/kyc/verification") {
      logMiddlewareActivity(request, "KYC_IN_PROGRESS_REDIRECT");
      return addSecurityHeaders(NextResponse.redirect(new URL("/platform/kyc/verification", request.url)));
    }
  }
  
  // Always redirect PENDING to KYC form page
  if (normalizedKycStatus === "PENDING" || !normalizedKycStatus || normalizedKycStatus === "NOT_SUBMITTED") {
    if (pathname !== "/platform/kyc" && pathname !== "/kyc") {
      logMiddlewareActivity(request, "KYC_PENDING_REDIRECT");
      return addSecurityHeaders(NextResponse.redirect(new URL("/platform/kyc", request.url)));
    }
  }

  /* ------------------------------------------------------------------------
     9️⃣ KYC GUARD (for other statuses and platform routes)
  ------------------------------------------------------------------------ */
  if ((isPlatformRoute || requiresKyc) && !isKycFlowRoute) {
    const kycRedirect = requireKycApproval(request, user);
    if (kycRedirect) {
      logMiddlewareActivity(request, "KYC_REQUIRED");
      return addSecurityHeaders(kycRedirect);
    }
  }

  /* ------------------------------------------------------------------------
     🔟 PASS THROUGH (authenticated)
  ------------------------------------------------------------------------ */
  const res = NextResponse.next();
  res.headers.set("x-user-id", user.id);
  res.headers.set("x-user-email", user.email);
  res.headers.set("x-kyc-status", user.kycStatus);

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