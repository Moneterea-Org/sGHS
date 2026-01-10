# Performance Monitoring Guide

This document describes the performance monitoring setup for the admin frontend.

## Overview

The admin frontend includes comprehensive performance monitoring to track:
- **Core Web Vitals** (LCP, FID, CLS, FCP, TTFB, INP)
- **API Response Times**
- **Page Load Performance**
- **Bundle Sizes**

## Web Vitals Monitoring

### Core Web Vitals Tracked

1. **LCP (Largest Contentful Paint)**
   - Measures loading performance
   - Good: < 2.5s, Needs Improvement: 2.5s-4s, Poor: > 4s

2. **FID (First Input Delay)** - Deprecated
   - Measures interactivity
   - Good: < 100ms, Needs Improvement: 100ms-300ms, Poor: > 300ms

3. **INP (Interaction to Next Paint)** - Replaces FID
   - Measures interactivity
   - Good: < 200ms, Needs Improvement: 200ms-500ms, Poor: > 500ms

4. **CLS (Cumulative Layout Shift)**
   - Measures visual stability
   - Good: < 0.1, Needs Improvement: 0.1-0.25, Poor: > 0.25

5. **FCP (First Contentful Paint)**
   - Measures initial render
   - Good: < 1.8s, Needs Improvement: 1.8s-3s, Poor: > 3s

6. **TTFB (Time to First Byte)**
   - Measures server response time
   - Good: < 800ms, Needs Improvement: 800ms-1.8s, Poor: > 1.8s

### Configuration

Web Vitals are automatically tracked via the `WebVitals` component in `app/layout.tsx`.

To enable in development, set:
```bash
NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING=true
```

### Analytics Integration

To send metrics to an analytics service, configure:
```bash
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-endpoint.com/api/vitals
```

The endpoint should accept POST requests with Web Vitals data.

## API Performance Monitoring

API response times are automatically tracked via Axios interceptors in `lib/axios.ts`.

### What's Tracked

- **Endpoint URL**
- **Response Time** (in milliseconds)
- **HTTP Status Code**
- **User Agent** (optional)

### Slow API Detection

API calls taking longer than 1 second are logged as warnings in the console.

## Bundle Size Analysis

### Using Bundle Analyzer

To analyze bundle sizes:

```bash
# Build with bundle analyzer
npm run build:analyze

# Or analyze existing build
npm run analyze:bundle
```

### Bundle Size Limits

- **Initial Bundle**: 200KB (recommended)
- **Total Bundle**: 500KB (recommended)
- **Individual Chunk**: 100KB (recommended)

### Interpreting Results

The bundle analyzer will:
1. Show total JS bundle size
2. List top 10 largest chunks
3. Warn about oversized chunks
4. Check against size limits

## Performance Targets

### Before Optimization
- Initial Page Load: 2-4 seconds
- Client Navigation: 1-2 seconds
- Time to Interactive: 3-5 seconds
- First Contentful Paint: 1.5-2.5 seconds

### After Optimization (Target)
- Initial Page Load: < 1 second
- Client Navigation: < 200ms
- Time to Interactive: < 1.5 seconds
- First Contentful Paint: < 0.5 seconds

## Monitoring in Production

### Environment Variables

```bash
# Enable performance monitoring
NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING=true

# Analytics endpoint (optional)
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://your-endpoint.com/api/vitals
```

### Viewing Metrics

1. **Development**: Metrics are logged to console
2. **Production**: Configure analytics endpoint to collect metrics
3. **Bundle Analysis**: Run `npm run build:analyze` after builds

## Best Practices

1. **Regular Monitoring**: Check bundle sizes after major changes
2. **Set Alerts**: Configure alerts for performance regressions
3. **Track Trends**: Monitor Web Vitals over time
4. **Optimize Slow APIs**: Review API performance logs regularly
5. **Bundle Budgets**: Set and enforce bundle size budgets in CI/CD

## Troubleshooting

### Web Vitals Not Reporting

- Check `NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING` is set
- Verify `WebVitals` component is in layout
- Check browser console for errors

### Bundle Analysis Fails

- Ensure build has completed (`npm run build`)
- Check `.next` directory exists
- Verify script has read permissions

### API Performance Not Tracked

- Verify Axios interceptors are configured
- Check `lib/axios.ts` has performance tracking
- Ensure `trackApiPerformance` is imported

## Next Steps

1. **Set up Analytics Endpoint**: Configure production analytics service
2. **CI/CD Integration**: Add bundle size checks to CI pipeline
3. **Lighthouse CI**: Set up automated Lighthouse testing
4. **Performance Budgets**: Define and enforce performance budgets
5. **Alerting**: Set up alerts for performance regressions

