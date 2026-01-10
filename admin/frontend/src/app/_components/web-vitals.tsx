"use client";

import { useEffect } from "react";
import { onCLS, onFID, onFCP, onLCP, onTTFB, onINP } from "web-vitals";
import { reportWebVitals } from "@/lib/performance";

/**
 * Web Vitals component to track Core Web Vitals
 * Automatically reports LCP, FID, CLS, FCP, TTFB, and INP
 */
export function WebVitals() {
  useEffect(() => {
    // Track Largest Contentful Paint (LCP)
    onLCP((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "LCP",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });

    // Track First Input Delay (FID) - deprecated, use INP instead
    onFID((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "FID",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });

    // Track Cumulative Layout Shift (CLS)
    onCLS((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "CLS",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });

    // Track First Contentful Paint (FCP)
    onFCP((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "FCP",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });

    // Track Time to First Byte (TTFB)
    onTTFB((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "TTFB",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });

    // Track Interaction to Next Paint (INP) - replaces FID
    onINP((metric) => {
      reportWebVitals({
        id: metric.id,
        name: "INP",
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        navigationType: metric.navigationType,
      });
    });
  }, []);

  return null;
}

