# Bundle Optimization Report

## Current Status

**Total JS Bundle Size**: 2.57 MB ⚠️ (Target: < 500KB)
**Oversized Chunks**: 6 chunks exceed 100KB limit
**Largest Chunk**: 342.66 KB (5924.50ce85eb05f5b2a0.js)

## Top 10 Largest Chunks

1. ⚠️ **5924.50ce85eb05f5b2a0.js**: 342.66 KB
2. ⚠️ **framework-135c25ac513ab715.js**: 185.34 KB
3. ⚠️ **cd088030-0706174b32b7185f.js**: 168.97 KB
4. ⚠️ **9813-b692f8b28708975a.js**: 168.5 KB
5. ⚠️ **main-4602d351223de74f.js**: 124.38 KB
6. ⚠️ **polyfills-42372ed130431b0a.js**: 109.96 KB
7. ✅ **9396-3d2d78cc9d78c028.js**: 96.88 KB
8. ✅ **6804-82aeb0b6b2bbfcde.js**: 75.14 KB
9. ✅ **284-66ba2642282daad5.js**: 59.22 KB
10. ✅ **4844.b1317dc42aa0e00c.js**: 57.53 KB

## Identified Issues

### 1. Recharts Library (Estimated ~200KB)
**Problem**: While some chart components are dynamically imported, there are still direct imports:
- `components/ui/chart.tsx` imports entire recharts: `import * as RechartsPrimitive from "recharts"`
- Some chart components directly import from recharts instead of using dynamic imports

**Impact**: Recharts is a large library (~200KB) and should be fully code-split

**Recommendations**:
- ✅ Already dynamically importing: `TransactionVolumeChart`, `ReserveBreakdown`, `StatusDistributionChart`, `RiskRatingChart`, `GrowthChart`
- ⚠️ Need to check: `audit-logs/_components/table-cell-viewer.tsx` (direct import)
- ⚠️ Need to check: `dashboard/components/revenue-breakdown.tsx` (direct import)
- ⚠️ Need to check: `dashboard/components/sales-chart.tsx` (direct import)
- ⚠️ Need to check: `frontend/kyc-aml/overview/_components/kyc-tier-chart.tsx` (direct import)

### 2. React Table Library (Estimated ~50-100KB)
**Problem**: `@tanstack/react-table` is imported in many places but not dynamically imported

**Impact**: React Table is included in the main bundle even when not needed

**Recommendations**:
- Consider lazy loading data tables on pages that don't need them immediately
- Most data tables are already on separate pages, so this might be less critical

### 3. Framework Bundle (185KB)
**Problem**: Next.js framework bundle is large

**Impact**: This is expected for Next.js 15, but we can optimize:
- Ensure we're using `output: "standalone"` (✅ already configured)
- Check if we can reduce polyfills

### 4. Main Bundle (124KB)
**Problem**: Main application bundle includes shared code

**Impact**: This includes common dependencies loaded on every page

**Recommendations**:
- Review what's in the main bundle using `npm run build:analyze`
- Ensure heavy dependencies are code-split

## Optimization Recommendations

### Priority 1: Fix Recharts Imports (High Impact)

1. **Update `components/ui/chart.tsx`**:
   - Instead of importing entire recharts, create wrapper components that are dynamically imported
   - Or use tree-shaking to only import needed components

2. **Audit all chart components**:
   - Ensure all chart components that use recharts are dynamically imported
   - Move any remaining direct imports to dynamic imports

### Priority 2: Analyze Large Chunks (Medium Impact)

1. **Use Bundle Analyzer**:
   ```bash
   npm run build:analyze
   ```
   This will open a visual representation showing what's in each chunk

2. **Identify duplicate dependencies**:
   - Check if the same library is included in multiple chunks
   - Use webpack-bundle-analyzer to find duplicates

### Priority 3: Optimize Polyfills (Low Impact)

1. **Review polyfills bundle** (109.96 KB):
   - Check if all polyfills are necessary
   - Consider using `@babel/preset-env` with proper browser targets
   - Next.js should handle this, but verify configuration

### Priority 4: Code Splitting Strategy

1. **Route-based splitting**:
   - ✅ Already implemented for heavy components
   - Consider splitting by route groups

2. **Vendor splitting**:
   - Split large vendor libraries into separate chunks
   - Configure webpack to create vendor chunks

## Action Items

### Immediate (This Week)
- [ ] Run `npm run build:analyze` to visualize bundle contents
- [ ] Audit all recharts imports and convert to dynamic imports
- [ ] Review `components/ui/chart.tsx` for optimization opportunities
- [ ] Check if any unused dependencies can be removed

### Short Term (Next Sprint)
- [ ] Implement vendor chunk splitting in webpack config
- [ ] Review and optimize polyfills
- [ ] Set up bundle size budgets in CI/CD
- [ ] Create alerts for bundle size regressions

### Long Term (Ongoing)
- [ ] Regular bundle size monitoring
- [ ] Performance budgets enforcement
- [ ] Consider alternative lighter libraries for charts if needed
- [ ] Review and optimize framework bundle

## Expected Improvements

After implementing Priority 1 optimizations:
- **Estimated reduction**: 200-300KB (removing recharts from main bundle)
- **New total**: ~2.2-2.3 MB (still high, but improved)

After full optimization:
- **Target total**: < 1 MB (realistic for a complex admin dashboard)
- **Target initial load**: < 200KB (first page load)

## Monitoring

- Run `npm run analyze:bundle` after each major change
- Set up CI/CD checks to fail if bundle size increases significantly
- Track bundle size trends over time

## Notes

- The 2.57 MB total includes ALL JavaScript chunks, not just the initial load
- Initial page load is likely much smaller (check with `build:analyze`)
- Some large chunks are acceptable if they're lazy-loaded
- Focus on optimizing the initial bundle size first

