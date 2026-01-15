// lib/middleware/session-validator.ts
import { type NextRequest } from "next/server";
import type { UserSession } from "./types";

/**
 * In-memory cache for session validation results
 * Key: userId + sessionId (from cookie)
 * Value: { user: UserSession, expiresAt: number }
 */
interface CacheEntry {
  user: UserSession;
  expiresAt: number;
}

const sessionCache = new Map<string, CacheEntry>();

// Cache TTL: 30 seconds (configurable via env)
const CACHE_TTL_MS = parseInt(process.env.SESSION_CACHE_TTL_MS || "30000", 10);

/**
 * Get cache key from request cookies
 */
function getCacheKey(request: NextRequest): string | null {
  const userId = request.cookies.get("_sghs_userId")?.value;
  if (!userId) return null;
  
  // Include session ID if available for better cache invalidation
  const sessionId = request.cookies.get("_sghs_sessionId")?.value;
  return sessionId ? `${userId}:${sessionId}` : userId;
}

/**
 * Clean expired cache entries (runs periodically)
 */
function cleanExpiredCache(): void {
  const now = Date.now();
  for (const [key, entry] of sessionCache.entries()) {
    if (entry.expiresAt < now) {
      sessionCache.delete(key);
    }
  }
}

// Clean cache every 60 seconds
if (typeof setInterval !== "undefined") {
  setInterval(cleanExpiredCache, 60000);
}

/**
 * Invalidate cache for a specific user
 */
export function invalidateSessionCache(userId: string): void {
  for (const [key] of sessionCache.entries()) {
    if (key.startsWith(`${userId}:`) || key === userId) {
      sessionCache.delete(key);
    }
  }
}

/**
 * Validates user session by calling the API
 * Returns user data if valid, null if invalid
 * Uses in-memory caching to reduce API calls
 */
export async function validateSession(
  request: NextRequest
): Promise<UserSession | null> {
  // Check cache first
  const cacheKey = getCacheKey(request);
  if (cacheKey) {
    const cached = sessionCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.user;
    }
    // Remove expired entry
    if (cached) {
      sessionCache.delete(cacheKey);
    }
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40003/api";
    
    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const response = await fetch(`${apiUrl}/auth/validate`, {
      method: "GET",
      headers: {
        Cookie: request.headers.get("cookie") || "",
        "Content-Type": "application/json",
      },
      credentials: "include",
      // Don't cache this request at HTTP level (we handle caching ourselves)
      cache: "no-store",
      // Add timeout to fail fast
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return null;
    }

    const userData = await response.json();
    const user = userData as UserSession;

    // Cache the result
    if (cacheKey) {
      sessionCache.set(cacheKey, {
        user,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
    }

    return user;
  } catch (error) {
    // If timeout or network error, try to return cached data if available
    if (cacheKey) {
      const cached = sessionCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.warn("Session validation failed, using cached data:", error);
        return cached.user;
      }
    }
    
    console.error("Session validation error:", error);
    return null;
  }
}