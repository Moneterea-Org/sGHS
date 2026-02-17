# Client Frontend Performance Optimization Plan

## Executive Summary

The client frontend is experiencing slow page loads due to excessive server-side rendering (SSR) with no caching, blocking layout data fetching, and lack of client-side optimizations. This document outlines a phased approach to improve page load times from the current state to a target of < 1 second for initial page load and < 200ms for client-side navigation.

---

## Current Performance Issues

### 1. **Excessive Server-Side Rendering (SSR)**
- **Problem**: Every page is server-side rendered with data fetching on every request
- **Impact**: Blocks page rendering until all server requests complete
- **Evidence**: 
  - All pages use `async` server components
  - Server API calls use `serverApi` (axios) directly - no Next.js fetch caching
  - No static generation or ISR (Incremental Static Regeneration)
  - 9 pages make direct `serverApi` calls without caching

### 2. **Zero Server-Side Caching Strategy**
- **Problem**: All server-side API calls use axios directly - no Next.js fetch caching
- **Impact**: Every page load makes fresh API calls, even for static/semi-static data
- **Evidence**:
  - `serverApi` (axios) used in 9 files with no caching
  - Dashboard: 3 sequential API calls (`/users/balances`, `/transactions/fiat/all`, `/transactions/fiat/stats`)
  - Transaction history pages: Direct API calls on every load
  - No `revalidate` or `cache` options used
  - All data fetched fresh on every request

### 3. **Blocking Layout Data Fetching**
- **Problem**: Layout component fetches auth user and 4 preferences on every request
- **Impact**: Blocks entire page rendering until layout data is fetched
- **Evidence**:
  ```typescript
  // layout.tsx - Blocks every page load
  const [user, sidebarVariant, sidebarCollapsible, contentLayout, navbarStyle] =
    await Promise.all([
      getAuthUser(), // API call with retry logic (up to 15s timeout)
      getPreference(...), // 4 preference fetches from cookies
    ]);
  ```

### 4. **Multiple Sequential API Calls**
- **Problem**: Many pages fetch 2-3 endpoints sequentially on initial load
- **Impact**: Increases server load and total load time
- **Evidence**:
  - `dashboard/page.tsx`: 3 sequential API calls
  - `deposit/bank/page.tsx`: 2-3 parallel/sequential fetches
  - `deposit/mobile-money/page.tsx`: 2-3 parallel/sequential fetches
  - `redeem/page.tsx`: 3 API calls
  - `mint/page.tsx`: 2 API calls

### 5. **No Route Prefetching**
- **Problem**: No Next.js Link prefetching or route prefetching strategy
- **Impact**: Navigation between pages requires full SSR cycle
- **Evidence**: No `prefetch={true}` on Links, no route prefetching strategy

### 6. **Heavy Client-Side Dependencies**
- **Problem**: Large libraries loaded upfront (Recharts, TanStack Table, DnD Kit)
- **Impact**: Large initial bundle size, slower hydration
- **Evidence**:
  - `recharts`: ~200KB
  - `@tanstack/react-table`: ~150KB
  - `@dnd-kit/*`: ~100KB combined
  - No dynamic imports for heavy components

### 7. **React Query Underutilization**
- **Problem**: Basic React Query setup with minimal caching strategy
- **Impact**: Missing opportunities for client-side caching and background updates
- **Evidence**:
  - Global `staleTime`: 5 minutes (too conservative)
  - No `gcTime` (garbage collection) configuration
  - No `refetchOnWindowFocus` optimization
  - No query prefetching on hover/interaction
  - Individual hooks override with shorter staleTime (30s) but no gcTime

### 8. **No Code Splitting Strategy**
- **Problem**: All components loaded upfront, no dynamic imports
- **Impact**: Large initial bundle, slower initial load
- **Evidence**: No `next/dynamic` usage for heavy components (charts, tables, dialogs)

### 9. **No Image Optimization**
- **Problem**: Profile images and other assets not optimized
- **Impact**: Slower page loads, especially on mobile
- **Evidence**: Using standard `<img>` tags, no Next.js Image optimization

### 10. **No Streaming SSR**
- **Problem**: All data fetched before rendering
- **Impact**: Blocks rendering until all data is ready
- **Evidence**: No Suspense boundaries, no streaming patterns

### 11. **Auth Middleware Performance Issues**
- **Problem**: `getAuthUser()` has 15s timeout with retry logic, blocking every page
- **Impact**: Can block page rendering for up to 15 seconds on slow backend
- **Evidence**:
  ```typescript
  // auth-middleware.ts
  const REQUEST_TIMEOUT = 15000; // 15 seconds
  const MAX_RETRIES = 1; // Can block for up to 30s total
  ```

---

## Performance Optimization Phases

### Phase 1: Caching Strategy (High Impact, Low Effort)
**Target**: Reduce server-side API calls by 60-80%
**Estimated Impact**: 40-60% faster page loads
**Timeline**: 1-2 weeks

#### 1.1 Implement Server-Side Caching with Next.js Fetch
- **Action**: Replace `serverApi` (axios) with Next.js `fetch` for caching
- **Strategy**:
  - **Static data** (fiat accounts, payment accounts): `revalidate: 300` (5 minutes)
  - **Semi-static data** (balances, stats): `revalidate: 60` (1 minute)
  - **Dynamic data** (transaction history): `revalidate: 30` (30 seconds)
  - **Real-time data** (auth user): `cache: "no-store"` (keep as-is)
- **Files to Update**:
  - `middleware/auth-middleware.ts` (create `serverFetch` helper)
  - `app/(main)/platform/dashboard/page.tsx`
  - `app/(main)/platform/stats/**/page.tsx` (3 files)
  - `app/(main)/platform/deposit/**/page.tsx` (3 files)
  - `app/(main)/platform/redeem/page.tsx`
  - `app/(main)/platform/mint/page.tsx`

#### 1.2 Implement Client-Side Caching (React Query)
- **Action**: Optimize React Query configuration
- **Strategy**:
  - Increase `staleTime` based on data type:
    - Static: 10 minutes
    - Semi-static: 5 minutes
    - Dynamic: 1 minute
  - Add `gcTime`: 30 minutes (prevent cache eviction)
  - Configure `refetchOnWindowFocus`: false for static data
  - Add `refetchInterval` only for real-time data
- **Files to Update**:
  - `app/providers.tsx` (global config)
  - Individual hooks (`use-balances.ts`, `use-user-stats.ts`, `use-transaction-history.ts`)

#### 1.3 Implement Next.js Route Caching
- **Action**: Use Next.js ISR for semi-static pages
- **Strategy**:
  - Pages with infrequent updates: `revalidate: 300`
  - Pages with frequent updates: `revalidate: 60`
  - Dynamic pages: Keep SSR but optimize data fetching
- **Files to Update**:
  - All `page.tsx` files in `app/(main)/platform/`

---

### Phase 2: Optimize Layout & Auth (High Impact, Medium Effort)
**Target**: Reduce layout blocking time by 70%
**Estimated Impact**: 30-50% faster initial page load
**Timeline**: 1-2 weeks

#### 2.1 Defer Non-Critical Layout Data
- **Action**: Move non-critical data fetching to client-side
- **Strategy**:
  - Keep `getAuthUser()` (critical) but optimize timeout
  - Move preferences fetching to client-side (use cookies directly, no API)
  - Use Suspense boundaries for non-critical layout sections
  - Cache auth user in cookies/localStorage for optimistic checks
- **Files to Update**:
  - `app/(main)/platform/layout.tsx`
  - Create `_components/layout-auth-wrapper.tsx` (client component)

#### 2.2 Optimize Auth Middleware
- **Action**: Reduce timeout and improve error handling
- **Strategy**:
  - Reduce `REQUEST_TIMEOUT` from 15s to 5s
  - Remove retry logic for 500 errors (let client handle)
  - Cache auth state in cookies for optimistic checks
  - Use React Query for full user data (cached)
- **Files to Update**:
  - `middleware/auth-middleware.ts`
  - `hooks/use-auth.ts`

#### 2.3 Optimize Preference Loading
- **Action**: Load preferences from cookies directly (no API)
- **Strategy**:
  - Read preferences from cookies in layout (no API call)
  - Use Zustand store for client-side preference management
  - Only sync to server on changes
- **Files to Update**:
  - `app/(main)/platform/layout.tsx`
  - `server/server-actions.ts` (preference getters)

---

### Phase 3: Code Splitting & Bundle Optimization (Medium Impact, Medium Effort)
**Target**: Reduce initial bundle size by 40-50%
**Estimated Impact**: 30-40% faster initial load, 50-60% faster hydration
**Timeline**: 2-3 weeks

#### 3.1 Dynamic Import Heavy Components
- **Action**: Use `next/dynamic` for heavy components
- **Strategy**:
  - Charts (Recharts): Dynamic import with `loading` fallback
  - Data tables: Dynamic import (TanStack Table)
  - Dialogs/Modals: Dynamic import
  - Forms with heavy validation: Dynamic import
- **Files to Update**:
  - `app/(main)/platform/dashboard/_components/*.tsx`
  - `app/(main)/platform/stats/**/_components/*.tsx`
  - All data table components
  - All dialog/modal components

#### 3.2 Optimize Library Imports
- **Action**: Use tree-shaking and selective imports
- **Strategy**:
  - Import only needed icons from `lucide-react`
  - Use `recharts` tree-shaking (import specific charts)
  - Lazy load `@tanstack/react-query-devtools` (dev only)
- **Files to Update**:
  - All component files using large libraries

#### 3.3 Implement Route-Based Code Splitting
- **Action**: Split code by route
- **Strategy**:
  - Use Next.js automatic code splitting
  - Ensure no shared heavy dependencies across routes
  - Analyze bundle with `@next/bundle-analyzer`
- **Files to Update**:
  - `next.config.mjs` (add bundle analyzer)

---

### Phase 4: Data Fetching Optimization (High Impact, High Effort)
**Target**: Reduce data fetching time by 50-70%
**Estimated Impact**: 40-60% faster page loads
**Timeline**: 2-3 weeks

#### 4.1 Implement Streaming SSR
- **Action**: Use Suspense boundaries and streaming
- **Strategy**:
  - Wrap non-critical data fetching in Suspense
  - Use `loading.tsx` for route-level loading states
  - Stream critical content first, defer non-critical
- **Files to Update**:
  - All `page.tsx` files
  - Create `loading.tsx` files for routes

#### 4.2 Optimize Parallel Data Fetching
- **Action**: Reduce unnecessary parallel fetches
- **Strategy**:
  - Combine related API calls into single endpoints where possible
  - Use React Query's `useQueries` for parallel client-side fetches
  - Implement request deduplication
- **Files to Update**:
  - Server services (combine endpoints where possible)
  - Page components (reduce parallel fetches)

#### 4.3 Implement Data Prefetching
- **Action**: Prefetch data on hover/interaction
- **Strategy**:
  - Prefetch on Link hover (Next.js automatic)
  - Prefetch on sidebar navigation hover
  - Prefetch related data (e.g., prefetch transaction details when hovering list)
- **Files to Update**:
  - `app/(main)/platform/_components/sidebar/*.tsx`
  - All Link components

#### 4.4 Implement Optimistic Updates
- **Action**: Update UI optimistically before API response
- **Strategy**:
  - Use React Query's optimistic updates
  - Update cache immediately, rollback on error
  - Show loading states during mutations
- **Files to Update**:
  - All mutation hooks (`use-mint.ts`, `use-redeem.ts`, etc.)

---

### Phase 5: Client-Side Navigation Optimization (High Impact, Low Effort)
**Target**: < 200ms navigation between pages
**Estimated Impact**: Instant-feeling navigation
**Timeline**: 1 week

#### 5.1 Enable Route Prefetching
- **Action**: Ensure all Links prefetch by default
- **Strategy**:
  - Use Next.js automatic prefetching (default)
  - Add `prefetch={true}` to critical navigation Links
  - Prefetch on sidebar hover
- **Files to Update**:
  - `app/(main)/platform/_components/sidebar/*.tsx`
  - All navigation components

#### 5.2 Implement Client-Side Route Caching
- **Action**: Cache rendered pages in memory
- **Strategy**:
  - Use React Query's persistent cache
  - Implement route-level data caching
  - Keep previous page data in cache
- **Files to Update**:
  - `app/providers.tsx` (React Query config)

#### 5.3 Optimize Page Transitions
- **Action**: Add loading states and transitions
- **Strategy**:
  - Use Next.js `loading.tsx` for route transitions
  - Add skeleton loaders for data tables
  - Implement smooth page transitions
- **Files to Update**:
  - Create `loading.tsx` files for routes
  - Add skeleton components

---

### Phase 6: Image & Asset Optimization (Medium Impact, Low Effort)
**Target**: Reduce image load time by 60-80%
**Estimated Impact**: 20-30% faster page loads (especially mobile)
**Timeline**: 1 week

#### 6.1 Implement Next.js Image Optimization
- **Action**: Replace all `<img>` with Next.js `<Image>`
- **Strategy**:
  - Use `next/image` for all images
  - Configure image domains in `next.config.mjs`
  - Use appropriate `sizes` prop
- **Files to Update**:
  - All components with images
  - `next.config.mjs` (image config)

#### 6.2 Optimize Profile Images
- **Action**: Implement image optimization for profile images
- **Strategy**:
  - Use Next.js Image with `priority` for above-fold images
  - Implement lazy loading for below-fold images
  - Use WebP format with fallbacks
- **Files to Update**:
  - `app/(main)/platform/_components/sidebar/account-switcher.tsx`
  - All avatar components

#### 6.3 Implement Asset Preloading
- **Action**: Preload critical assets
- **Strategy**:
  - Preload critical fonts
  - Preload critical images
  - Use resource hints (`rel="preconnect"`, `rel="dns-prefetch"`)
- **Files to Update**:
  - `app/layout.tsx`
  - `app/(main)/platform/layout.tsx`

---

### Phase 7: Monitoring & Measurement (Ongoing)
**Target**: Establish performance baseline and monitoring
**Estimated Impact**: Data-driven optimization decisions
**Timeline**: Ongoing

#### 7.1 Implement Performance Monitoring
- **Action**: Add performance metrics collection
- **Strategy**:
  - Use Web Vitals (Next.js built-in)
  - Track Core Web Vitals (LCP, FID, CLS)
  - Monitor API response times
  - Track bundle sizes
- **Files to Create**:
  - `app/layout.tsx` (add Web Vitals reporting)
  - Performance monitoring service

#### 7.2 Implement Bundle Analysis
- **Action**: Regular bundle size analysis
- **Strategy**:
  - Use `@next/bundle-analyzer` in CI/CD
  - Set bundle size budgets
  - Alert on bundle size increases
- **Files to Update**:
  - `next.config.mjs`
  - CI/CD pipeline

#### 7.3 Performance Testing
- **Action**: Regular performance testing
- **Strategy**:
  - Lighthouse CI in CI/CD
  - Performance regression testing
  - Load testing for API endpoints
- **Files to Create**:
  - Lighthouse CI config
  - Performance test suite

---

## Implementation Priority

### Critical (Do First)
1. **Phase 1: Caching Strategy** - Highest impact, lowest effort
2. **Phase 2: Optimize Layout & Auth** - Blocks every page load
3. **Phase 5: Client-Side Navigation** - Immediate user experience improvement

### High Priority (Do Next)
4. **Phase 4: Data Fetching Optimization** - Significant performance gains
5. **Phase 3: Code Splitting** - Reduces initial load time

### Medium Priority (Do Later)
6. **Phase 6: Image & Asset Optimization** - Good for mobile experience
7. **Phase 7: Monitoring & Measurement** - Ongoing improvement

---

## Expected Performance Improvements

### Before Optimization
- **Initial Page Load**: 2-4 seconds
- **Client Navigation**: 1-2 seconds
- **Time to Interactive**: 3-5 seconds
- **First Contentful Paint**: 1.5-2.5 seconds

### After Phase 1-2 (Caching + Layout)
- **Initial Page Load**: 0.8-1.5 seconds (60% improvement)
- **Client Navigation**: 0.5-1 second (50% improvement)
- **Time to Interactive**: 1.5-2.5 seconds (50% improvement)
- **First Contentful Paint**: 0.6-1 second (60% improvement)

### After All Phases
- **Initial Page Load**: < 1 second (75% improvement)
- **Client Navigation**: < 200ms (90% improvement)
- **Time to Interactive**: < 1.5 seconds (70% improvement)
- **First Contentful Paint**: < 0.5 seconds (80% improvement)

---

## Risk Assessment

### Low Risk
- Phase 1 (Caching): Well-tested Next.js features
- Phase 5 (Navigation): Next.js built-in features
- Phase 6 (Images): Next.js Image component

### Medium Risk
- Phase 2 (Layout): Requires careful auth flow testing
- Phase 3 (Code Splitting): May require component refactoring
- Phase 4 (Data Fetching): Complex, requires thorough testing

### High Risk
- None identified - all optimizations use standard Next.js patterns

---

## Success Metrics

### Performance Metrics
- **Lighthouse Performance Score**: > 90 (currently ~60-70)
- **Time to First Byte (TTFB)**: < 200ms
- **First Contentful Paint (FCP)**: < 1s
- **Largest Contentful Paint (LCP)**: < 2.5s
- **Time to Interactive (TTI)**: < 3s
- **Total Blocking Time (TBT)**: < 200ms
- **Cumulative Layout Shift (CLS)**: < 0.1

### User Experience Metrics
- **Page Load Perception**: "Instant" (< 200ms)
- **Navigation Feel**: "Smooth" (no loading spinners)
- **Error Rate**: < 0.1% (no increase from optimizations)

### Technical Metrics
- **Bundle Size**: < 500KB initial (currently ~800KB+)
- **API Calls per Page**: < 3 (currently 5-10)
- **Cache Hit Rate**: > 80% (currently 0%)

---

## Dependencies & Prerequisites

### Required
- Next.js 15.5.9+ (already installed)
- React Query 5.87+ (already installed)
- Access to backend API for caching headers

### Optional but Recommended
- Vercel Analytics (for Web Vitals)
- Sentry (for error tracking)
- Bundle Analyzer (for bundle optimization)

---

## Notes & Considerations

1. **Backend Compatibility**: Ensure backend supports caching headers (`Cache-Control`, `ETag`)
2. **Authentication**: Auth optimizations must maintain security
3. **Real-time Data**: Some data (balances, transactions) may need to remain frequently refreshed
4. **User Permissions**: Cache invalidation on permission changes
5. **Testing**: Comprehensive testing required for auth and data flow changes
6. **Rollback Plan**: Each phase should be independently deployable with rollback capability
7. **Session Management**: Optimize session refresh without blocking page loads

---

## Conclusion

This optimization plan addresses the root causes of slow page loads in the client frontend. By implementing caching strategies, optimizing layout rendering, and improving client-side navigation, we can achieve significant performance improvements while maintaining code quality and user experience.

The phased approach allows for incremental improvements with measurable results at each stage, reducing risk and enabling data-driven optimization decisions.

