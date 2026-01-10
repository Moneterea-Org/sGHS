/**
 * Centralized cache configuration for server-side fetches
 * 
 * Usage:
 * ```ts
 * fetch(url, {
 *   ...options,
 *   next: CACHE_CONFIG.LISTS, // For list pages
 * })
 * ```
 */

export const CACHE_CONFIG = {
  // Dashboard and stats - frequently changing data
  DASHBOARD: { revalidate: 30 }, // 30 seconds
  
  // List pages - moderately changing data
  LISTS: { revalidate: 60 }, // 1 minute
  
  // Detail pages - needs fresh data but can cache briefly
  DETAILS: { revalidate: 30 }, // 30 seconds
  
  // Settings pages - rarely changes
  SETTINGS: { revalidate: 300 }, // 5 minutes
  
  // Static content - rarely changes
  STATIC: { revalidate: 3600 }, // 1 hour
  
  // No cache - only for critical real-time data
  NO_CACHE: { cache: "no-store" as const },
} as const;

