"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function getValueFromCookie(
  key: string,
): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(key)?.value;
}

export async function setValueToCookie(
  key: string,
  value: string,
  options: { path?: string; maxAge?: number } = {},
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(key, value, {
    path: options.path ?? "/",
    maxAge: options.maxAge ?? 60 * 60 * 24 * 7, // default: 7 days
  });
}

export async function getPreference<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): Promise<T> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(key);
  const value = cookie ? cookie.value.trim() : undefined;
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/**
 * Revalidate auth-related paths to clear cache after KYC submission
 * This ensures middleware and getAuthUser() see updated KYC status
 */
export async function revalidateAuthPaths() {
  // Revalidate all platform routes to ensure fresh auth data
  revalidatePath("/platform", "layout");
  revalidatePath("/platform/kyc", "page");
  revalidatePath("/platform/kyc/verification", "page");
  revalidatePath("/platform/dashboard", "page");
}
