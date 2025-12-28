import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Check if route is protected
 */
const isProtectedRoute = (pathname: string): boolean => {
  return pathname.startsWith("/platform");
};

/**
 * Check if route is auth route
 */
const isAuthRoute = (pathname: string): boolean => {
  return pathname.startsWith("/auth");
};

/**
 * Check if user has authentication cookie
 */
function hasAuthCookie(request: NextRequest): boolean {
  const cookie = request.cookies.get("_sghs_staffId");
  return !!cookie?.value;
}

/**
 * Main middleware function
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Define public routes that don't require authentication
  const publicRoutes = [
    "/api",
    "/_next",
    "/favicon.ico",
  ];

  // Check if the current path is a public route
  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route),
  );

  // Allow public routes to pass through
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Check if user has auth cookie
  const hasCookie = hasAuthCookie(request);
  
  // Handle auth routes
  if (isAuthRoute(pathname)) {
    // If user has cookie, redirect to dashboard
    // Full verification happens on backend when API is called
    if (hasCookie) {
      const redirectUrl = request.nextUrl.searchParams.get("redirect") || "/platform/dashboard";
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }
    // User is not authenticated, allow access to auth pages
    return NextResponse.next();
  }

  // Handle protected routes
  if (isProtectedRoute(pathname)) {
    // If no cookie, redirect to login
    if (!hasCookie) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Cookie exists, allow access
    // Full verification happens on backend when API is called
    return NextResponse.next();
  }

  // All other routes - allow access
  return NextResponse.next();
}

/**
 * Configure which routes the middleware should run on
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - Static file extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot)$).*)",
  ],
};

