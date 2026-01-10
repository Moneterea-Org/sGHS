/**
 * Performance monitoring utilities
 * Tracks Core Web Vitals and custom performance metrics
 */

export interface WebVitalsMetric {
  id: string;
  name: string;
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  delta: number;
  navigationType: string;
}

export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  url: string;
  userAgent?: string;
}

/**
 * Report Web Vitals to analytics service
 * In production, this would send to your analytics platform (e.g., Google Analytics, Vercel Analytics)
 */
export function reportWebVitals(metric: WebVitalsMetric) {
  // Only report in production or when explicitly enabled
  if (process.env.NODE_ENV !== "production" && !process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING) {
    return;
  }

  // Log to console in development
  if (process.env.NODE_ENV === "development") {
    console.log("[Web Vitals]", metric);
  }

  // Send to analytics service (implement based on your analytics provider)
  // Example: Send to Vercel Analytics, Google Analytics, or custom endpoint
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", metric.name, {
      event_category: "Web Vitals",
      value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
      event_label: metric.id,
      non_interaction: true,
    });
  }

  // Send to custom analytics endpoint (if configured)
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT) {
    fetch(process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(metric),
      keepalive: true, // Keep request alive even after page unload
    }).catch(() => {
      // Silently fail - don't block user experience
    });
  }
}

/**
 * Track API response times
 */
export function trackApiPerformance(
  endpoint: string,
  duration: number,
  status: number
) {
  if (process.env.NODE_ENV !== "production" && !process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING) {
    return;
  }

  const metric: PerformanceMetric = {
    name: "api_response_time",
    value: duration,
    timestamp: Date.now(),
    url: endpoint,
    userAgent: typeof window !== "undefined" ? window.navigator.userAgent : undefined,
  };

  // Log slow API calls (> 1 second)
  if (duration > 1000) {
    console.warn(`[Performance] Slow API call: ${endpoint} took ${duration}ms`);
  }

  // Send to analytics (if configured)
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT) {
    fetch(`${process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT}/api`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...metric, status }),
      keepalive: true,
    }).catch(() => {
      // Silently fail
    });
  }
}

/**
 * Track page load performance
 */
export function trackPageLoad(metric: {
  page: string;
  loadTime: number;
  domContentLoaded: number;
  firstPaint?: number;
  firstContentfulPaint?: number;
}) {
  if (process.env.NODE_ENV !== "production" && !process.env.NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING) {
    return;
  }

  if (process.env.NODE_ENV === "development") {
    console.log("[Page Load]", metric);
  }

  // Send to analytics (if configured)
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT) {
    fetch(`${process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT}/page-load`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...metric,
        timestamp: Date.now(),
        url: typeof window !== "undefined" ? window.location.href : "",
      }),
      keepalive: true,
    }).catch(() => {
      // Silently fail
    });
  }
}

// Extend Window interface for gtag
declare global {
  interface Window {
    gtag?: (
      command: string,
      targetId: string,
      config?: Record<string, unknown>
    ) => void;
  }
}

