
// lib/middleware/rate-limiter.ts
import { type NextRequest } from "next/server";

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetAt: number;
  };
}

// In-memory store (use Redis in production)
const rateLimitStore: RateLimitStore = {};

/**
 * Extracts IP address from request headers
 */
function getClientIp(request: NextRequest): string {
  // Try various headers (in order of preference)
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwardedFor.split(",")[0].trim();
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }

  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  // Fallback to anonymous if no IP found
  return "anonymous";
}

/**
 * Simple rate limiter (replace with Redis in production)
 */
export function checkRateLimit(
  request: NextRequest,
  limit: number = 100,
  windowMs: number = 60000 // 1 minute
): { allowed: boolean; remaining: number } {
  // Get identifier (IP or user ID)
  const identifier =
    request.cookies.get("_sghs_userId")?.value ||
    getClientIp(request);

  const now = Date.now();
  const key = `${identifier}:${Math.floor(now / windowMs)}`;

  // Clean up old entries
  Object.keys(rateLimitStore).forEach((k) => {
    if (rateLimitStore[k].resetAt < now) {
      delete rateLimitStore[k];
    }
  });

  // Check rate limit
  const record = rateLimitStore[key];
  
  if (!record) {
    rateLimitStore[key] = {
      count: 1,
      resetAt: now + windowMs,
    };
    return { allowed: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  record.count++;
  return { allowed: true, remaining: limit - record.count };
}