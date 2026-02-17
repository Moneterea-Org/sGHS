
// lib/middleware/route-guards.ts
import { type NextRequest, NextResponse } from "next/server";
import type { UserSession } from "./types";

/**
 * Guard: Requires email verification
 */
export function requireEmailVerification(
  request: NextRequest,
  user: UserSession
): NextResponse | null {
  if (!user.emailVerified) {
    return NextResponse.redirect(
      new URL("/verify-email", request.url)
    );
  }
  return null;
}

/**
 * Guard: Requires KYC approval
 * Based on old middleware logic - only redirects if KYC is not completed
 * 
 * Key logic from old middleware:
 * - If APPROVED/VERIFIED and on KYC page → redirect to dashboard
 * - If NOT on KYC page and status is null/PENDING → redirect to KYC form
 * - If NOT on KYC page and status is UNDER_REVIEW → redirect to verification
 * - If NOT on KYC page and status is APPROVED → allow access (no redirect)
 */
export function requireKycApproval(
  request: NextRequest,
  user: UserSession
): NextResponse | null {
  const { kycStatus } = user;
  const pathname = request.nextUrl.pathname;
  
  // Normalize KYC status to uppercase (matching old middleware behavior)
  // Handle both string and undefined/null cases
  const normalizedStatus = kycStatus ? String(kycStatus).toUpperCase() : undefined;
  
  // Check if user is already on a KYC flow page
  const isKycPage = 
    pathname.startsWith("/platform/kyc") ||
    pathname.startsWith("/kyc");
  
  // If user is APPROVED (or VERIFIED) and trying to access KYC pages, redirect to dashboard
  // This matches old middleware line 233-236
  if ((normalizedStatus === "APPROVED" || normalizedStatus === "VERIFIED") && isKycPage) {
    return NextResponse.redirect(
      new URL("/platform/dashboard", request.url)
    );
  }
  
  // Always redirect based on KYC status (even if already on a KYC page)
  // Redirect to KYC form if status is null, undefined, NOT_SUBMITTED, or PENDING
  if (!normalizedStatus || normalizedStatus === "NOT_SUBMITTED" || normalizedStatus === "PENDING") {
    // Only redirect if not already on the correct page
    if (pathname !== "/platform/kyc" && pathname !== "/kyc") {
      return NextResponse.redirect(
        new URL("/platform/kyc", request.url)
      );
    }
  }
  
  // Always redirect to KYC verification if status is IN_PROGRESS
  if (normalizedStatus === "IN_PROGRESS" || normalizedStatus === "UNDER_REVIEW") {
    // Only redirect if not already on the verification page
    if (pathname !== "/platform/kyc/verification" && pathname !== "/kyc/verification") {
      return NextResponse.redirect(
        new URL("/platform/kyc/verification", request.url)
      );
    }
  }
  
  // Redirect to KYC resubmit if status is REJECTED or FAILED
  if (normalizedStatus === "REJECTED" || normalizedStatus === "FAILED") {
    // Only redirect if not already on the resubmit page
    if (pathname !== "/platform/kyc/resubmit" && pathname !== "/kyc/resubmit") {
      return NextResponse.redirect(
        new URL("/platform/kyc/resubmit", request.url)
      );
    }
  }
  
  // If user is NOT on KYC pages and status requires KYC, redirect
  if (!isKycPage) {
    // If status is APPROVED (or VERIFIED), allow access - no redirect
    // This matches old middleware behavior where APPROVED users can access platform
    if (normalizedStatus === "APPROVED" || normalizedStatus === "VERIFIED") {
      return null; // User has completed KYC, allow access
    }
    
    // For any other status that requires KYC completion, redirect to appropriate page
    // (This is handled above, but keeping for clarity)
  }
  
  // For any other status or edge cases, allow access (fail open)
  return null;
}

/**
 * Guard: Requires MFA setup (if enabled)
 */
export function requireMfaSetup(
  request: NextRequest,
  user: UserSession
): NextResponse | null {
  // If MFA is required by policy but user hasn't set it up
  const mfaRequired = process.env.NEXT_PUBLIC_REQUIRE_MFA === "true";
  
  if (mfaRequired && !user.mfaEnabled) {
    return NextResponse.redirect(
      new URL("/mfa/setup", request.url)
    );
  }

  return null;
}

/**
 * Guard: Business account specific checks
 */
export function requireBusinessVerification(
  request: NextRequest,
  user: UserSession
): NextResponse | null {
  if (user.accountType === "BUSINESS") {
    // Add additional business-specific checks here
    // e.g., business profile completion, director verification, etc.
  }
  return null;
}