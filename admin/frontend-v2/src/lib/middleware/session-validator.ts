import { type NextRequest } from "next/server";
import type { StaffSession } from "./types";

interface CacheEntry {
  user: StaffSession;
  expiresAt: number;
}

const sessionCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = parseInt(process.env.SESSION_CACHE_TTL_MS || "30000", 10);

function getCacheKey(request: NextRequest): string | null {
  const staffId = request.cookies.get("_sghs_staffId")?.value;
  return staffId || null;
}

function cleanExpiredCache(): void {
  const now = Date.now();
  for (const [key, entry] of sessionCache.entries()) {
    if (entry.expiresAt < now) {
      sessionCache.delete(key);
    }
  }
}

if (typeof setInterval !== "undefined") {
  setInterval(cleanExpiredCache, 60000);
}

export function invalidateSessionCache(staffId: string): void {
  sessionCache.delete(staffId);
}

export async function validateSession(
  request: NextRequest
): Promise<StaffSession | null> {
  const cacheKey = getCacheKey(request);
  if (cacheKey) {
    const cached = sessionCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.user;
    }
    if (cached) {
      sessionCache.delete(cacheKey);
    }
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:40000/api";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${apiUrl}/auth/validate`, {
      method: "GET",
      headers: {
        Cookie: request.headers.get("cookie") || "",
        "Content-Type": "application/json",
      },
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return null;
    }

    const userData = (await response.json()) as StaffSession;

    if (cacheKey) {
      sessionCache.set(cacheKey, {
        user: userData,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
    }

    return userData;
  } catch (error) {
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
