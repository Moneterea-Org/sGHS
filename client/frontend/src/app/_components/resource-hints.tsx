"use client";

import { useEffect } from "react";

/**
 * Resource Hints Component
 * Adds preconnect and dns-prefetch links for performance optimization
 * This is a client component that adds resource hints to the document head
 */
export function ResourceHints() {
  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) return;

      const apiDomain = new URL(apiUrl).origin;

      // Check if links already exist to avoid duplicates
      const existingPreconnect = document.querySelector(`link[rel="preconnect"][href="${apiDomain}"]`);
      const existingDnsPrefetch = document.querySelector(`link[rel="dns-prefetch"][href="${apiDomain}"]`);

      // Add preconnect for API domain
      if (!existingPreconnect) {
        const preconnect = document.createElement("link");
        preconnect.rel = "preconnect";
        preconnect.href = apiDomain;
        document.head.appendChild(preconnect);
      }

      // Add dns-prefetch for API domain
      if (!existingDnsPrefetch) {
        const dnsPrefetch = document.createElement("link");
        dnsPrefetch.rel = "dns-prefetch";
        dnsPrefetch.href = apiDomain;
        document.head.appendChild(dnsPrefetch);
      }
    } catch (error) {
      // Silently fail if URL parsing fails
      console.warn("Failed to add resource hints:", error);
    }
  }, []);

  return null;
}

