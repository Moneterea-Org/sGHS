// lib/utils/idempotency.ts

/**
 * Generates a unique idempotency key for API requests
 * Format: alphanumeric with dashes/underscores, max 100 characters
 * 
 * @param prefix - Optional prefix for the key (e.g., "mint", "redeem")
 * @param userId - Optional user ID to include in the key
 * @returns A unique idempotency key string
 */
export function generateIdempotencyKey(prefix: string = "mint", userId?: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10); // 8 random alphanumeric chars
  
  // Build the key parts
  const parts: string[] = [prefix];
  
  if (userId) {
    // Truncate userId if needed to keep under 100 chars
    parts.push(userId.substring(0, 20));
  }
  
  parts.push(timestamp.toString());
  parts.push(random);
  
  // Join with underscores and ensure it's under 100 characters
  let key = parts.join("_");
  
  // Ensure it's alphanumeric with dashes/underscores only
  key = key.replace(/[^a-zA-Z0-9_-]/g, "_");
  
  // Truncate to max 100 characters if needed
  if (key.length > 100) {
    key = key.substring(0, 100);
    // Ensure it doesn't end with a dash or underscore
    key = key.replace(/[-_]+$/, "");
  }
  
  return key;
}

