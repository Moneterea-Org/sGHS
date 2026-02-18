# Frontend Data Fetching Deep Dive (v2 Only)

**Date:** 2026-02-18  
**Scope:** `client/frontend-v2` and `admin/frontend-v2` only  
**Purpose:** Provide a detailed, evidence-based response to backend concerns about duplicate API traffic, server pressure, and maintainability.

---

## 1) Executive Verdict

Backend is **partly right**.

- There are real hotspots where we do **SSR fetch + client React Query fetch** for the same resource.
- There are also intentional **hover/focus/touch prefetch** patterns that can cause burst traffic.
- There is broad **polling** (`refetchInterval`) across many hooks.
- Some observed traffic in Network panel is **Next.js RSC/dev navigation noise**, not always duplicate business API calls.

So the complaint is directionally valid, but “everything is duplicated everywhere” is overstated.

---

## 2) High-Level Findings (Measured from v2 code)

- Pages importing server fetch modules in v2 app routes: **26**
- `prefetchQuery(...)` call sites in v2 app components: **19**
- Hooks with `refetchInterval` in v2: **48**
- Server/API wrappers using `cookies()` in v2: **24**

These numbers explain why backend sees elevated request volume.

---

## 3) Where “Twice Calls” Actually Come From

## 3.1 Hybrid SSR + Client Query Handoff

Pattern:
1. Server component fetches API data (with cookie forwarding) and passes `initialData`.
2. Client component/hook uses `useQuery` on same logical dataset.
3. Query stays fresh briefly, then refetches via `refetchInterval` or when stale.

This is not always an immediate duplicate call, but it is a second fetch path for the same data lifecycle.

### Concrete v2 examples

#### `client/frontend-v2` withdrawals
- Server fetch:
  - `client/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx:1`
  - `client/frontend-v2/src/lib/api/withdrawals.server.ts:13`
- Client query on same data:
  - `client/frontend-v2/src/hooks/use-pending-withdrawals.ts:19`
  - polling: `client/frontend-v2/src/hooks/use-pending-withdrawals.ts:25`

#### `client/frontend-v2` completed withdrawals
- Server fetch:
  - `client/frontend-v2/src/app/(main)/platform/withdrawals/completed/page.tsx:1`
  - `client/frontend-v2/src/lib/api/withdrawals.server.ts:36`
- Client query:
  - `client/frontend-v2/src/hooks/use-completed-withdrawals.ts:19`
  - polling: `client/frontend-v2/src/hooks/use-completed-withdrawals.ts:25`

#### `client/frontend-v2` onchain settings (3 SSR fetches + client cards/hooks)
- Server prefetch bundle:
  - `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx:1`
  - `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx:7`
- Client component receives initial data:
  - `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/_components/onchain-settings-client.tsx:42`
- Hooks involved (with polling):
  - `client/frontend-v2/src/hooks/use-balances.ts:14`
  - `client/frontend-v2/src/hooks/use-balances.ts:20`
  - `client/frontend-v2/src/hooks/use-active-chains.ts:11`
  - `client/frontend-v2/src/hooks/use-active-chains.ts:19`
  - `client/frontend-v2/src/hooks/use-burn-addresses.ts:14`
  - `client/frontend-v2/src/hooks/use-burn-addresses.ts:23`

#### `client/frontend-v2` KYC verification
- Server fetch/auth gate:
  - `client/frontend-v2/src/app/(main)/platform/kyc/verification/page.tsx:2`
  - `client/frontend-v2/src/app/(main)/platform/kyc/verification/page.tsx:25`
- Client query:
  - `client/frontend-v2/src/app/(main)/platform/kyc/verification/_components/kyc-verification-client.tsx:25`
  - `client/frontend-v2/src/hooks/use-kyc.ts:16`
  - polling: `client/frontend-v2/src/hooks/use-kyc.ts:22`

#### `admin/frontend-v2` dashboard
- Server fetch:
  - `admin/frontend-v2/src/app/(main)/platform/dashboard/page.tsx:1`
  - `admin/frontend-v2/src/services/dashboard.server.ts:14`
- Client query + polling:
  - `admin/frontend-v2/src/hooks/use-dashboard.ts:15`
  - `admin/frontend-v2/src/hooks/use-dashboard.ts:21`

#### `admin/frontend-v2` mints pages
- Server fetch page:
  - `admin/frontend-v2/src/app/(main)/platform/mints/pending/page.tsx:1`
- Client query:
  - `admin/frontend-v2/src/app/(main)/platform/mints/pending/_components/pending-mints-page-client.tsx:73`
  - `admin/frontend-v2/src/hooks/use-mints.ts:50`
  - polling: `admin/frontend-v2/src/hooks/use-mints.ts:56`

#### `admin/frontend-v2` withdrawals/payouts pages
- Server fetch pages:
  - `admin/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx:1`
  - `admin/frontend-v2/src/app/(main)/platform/payouts/pending/page.tsx:1`
- Client hooks:
  - `admin/frontend-v2/src/hooks/use-withdrawals.ts:27`
  - polling: `admin/frontend-v2/src/hooks/use-withdrawals.ts:33`
  - `admin/frontend-v2/src/hooks/use-payouts.ts:23`
  - polling: `admin/frontend-v2/src/hooks/use-payouts.ts:29`

---

## 3.2 Hover/Focus/Touch Prefetch Bursts

These are significant contributors to “looks like duplicates” in network traces.

### Main sidebar prefetch (`client/frontend-v2`)
- Prefetch call sites:
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:208`
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:215`
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:222`
  - plus batched `Promise.all` blocks around `:230`, `:251`, `:276`, `:298`
- Trigger binding:
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:340`
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:341`
  - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx:342`

### Account settings cards prefetch (`client/frontend-v2`)
- Prefetch call sites:
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:95`
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:102`
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:109`
- Trigger binding:
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:129`
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:130`
  - `client/frontend-v2/src/app/(main)/platform/account/_components/settings-cards.tsx:131`

Impact:
- Moving cursor/focus across menu items can prefetch multiple endpoints before navigation happens.
- On touch devices, `onTouchStart` can prefetch aggressively.

---

## 3.3 Broad Polling Surface (`refetchInterval`)

v2 has 48 hooks with polling intervals.

Representative examples:
- `client/frontend-v2/src/hooks/use-mints.ts:23`
- `client/frontend-v2/src/hooks/use-deposits.ts:23`
- `client/frontend-v2/src/hooks/use-redemptions.ts:23`
- `client/frontend-v2/src/hooks/use-wallets.ts:22`
- `client/frontend-v2/src/hooks/use-balances.ts:20`
- `admin/frontend-v2/src/hooks/use-dashboard.ts:21`
- `admin/frontend-v2/src/hooks/use-withdrawals.ts:33`
- `admin/frontend-v2/src/hooks/use-payouts.ts:29`
- `admin/frontend-v2/src/hooks/use-mints.ts:56`
- `admin/frontend-v2/src/hooks/use-pending-redemptions.ts:20`

Impact:
- Even without user actions, open tabs continuously generate backend traffic.
- Combined with hybrid SSR/client and prefetch, total traffic multiplies.

---

## 3.4 Cookie-Forwarding Server Wrappers

Many v2 server wrappers manually read cookies and forward them to API.

Examples:
- `client/frontend-v2/src/lib/api/withdrawals.server.ts:17`
- `client/frontend-v2/src/lib/api/mints.server.ts:12`
- `client/frontend-v2/src/lib/api/balances.server.ts:13`
- `admin/frontend-v2/src/services/dashboard.server.ts:15`
- `admin/frontend-v2/src/services/redemptions.server.ts:15`

Impact:
- If same logical dataset is also fetched on client, backend receives authenticated requests from both paths.

---

## 3.5 401 Retry Behavior Adds Additional Requests

Both v2 API clients retry via `/auth/validate` on first 401.

- `client/frontend-v2/src/lib/api/client.ts:57`
- `client/frontend-v2/src/lib/api/client.ts:62`

Impact:
- A failing endpoint can become 2+ requests (original + validate + retry original).
- This is intentional resilience logic, but it inflates observed request count during auth churn.

---

## 3.6 Why Network Tab Looks Even Noisier

- Next.js App Router emits RSC requests (`?_rsc=...`) during navigation.
- In dev mode, additional framework/debug requests appear.
- These are not always duplicate backend business API requests, but they do add network noise and can hide the true source of backend load.

---

## 4) Complete v2 Route Inventory Using Server Imports

These routes currently import server-fetch modules in v2:

### `client/frontend-v2`
- `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx:1`
- `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx:2`
- `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx:3`
- `client/frontend-v2/src/app/(main)/platform/kyc/page.tsx:2`
- `client/frontend-v2/src/app/(main)/platform/kyc/verification/page.tsx:2`
- `client/frontend-v2/src/app/(main)/platform/kyc/verification/page.tsx:3`
- `client/frontend-v2/src/app/(main)/platform/withdrawals/completed/[id]/page.tsx:8`
- `client/frontend-v2/src/app/(main)/platform/withdrawals/completed/page.tsx:1`
- `client/frontend-v2/src/app/(main)/platform/withdrawals/pending/[id]/page.tsx:8`
- `client/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx:1`

### `admin/frontend-v2`
- `admin/frontend-v2/src/app/(main)/platform/dashboard/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/kyc/overview/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/mints/completed/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/mints/failed/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/mints/initiated/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/mints/pending/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/payouts/completed/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/payouts/pending/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/redemptions/burned/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/redemptions/completed/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/settings/blockchain/page.tsx:2`
- `admin/frontend-v2/src/app/(main)/platform/settings/deposits/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/settings/redemptions/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/withdrawals/completed/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/withdrawals/payout/page.tsx:1`
- `admin/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx:1`

Note: some of these are auth/session gating and may not independently create duplicate business data fetches, but they are all SSR data-entry points.

---

## 5) Are We Already Client-Only Anywhere in v2?

Yes. Example in admin-v2 deposits transactions area:
- Page is client-only shell:
  - `admin/frontend-v2/src/app/(main)/platform/transactions/pending/page.tsx:1`
- Data fetched by client hook:
  - `admin/frontend-v2/src/app/(main)/platform/transactions/pending/_components/pending-deposits-page-client.tsx:70`
  - `admin/frontend-v2/src/hooks/use-pending-deposits.ts:13`

This is important in backend discussions: the issue is real but not universal.

---

## 6) Defense Position for Frontend (Technically Accurate)

Use this framing:

1. We agree there are hybrid + prefetch + polling hotspots that inflate request volume.
2. The screenshots combine true business API calls with App Router RSC/dev noise.
3. Not all v2 routes are hybrid; some are already client-only and should be the pattern for authenticated dashboard pages.
4. We will move to a stricter route policy to reduce server pressure.

---

## 7) Recommended v2 Policy (No Implementation in this doc)

## 7.1 Route ownership rule
- For authenticated dashboard data pages, choose **one owner**:
  - **Client-owned** fetch (preferred default for admin/dashboard UX), or
  - **Server-owned** fetch (rare, for explicit reasons).
- Avoid SSR+CSR dual ownership for same dataset unless there is a measured, justified reason.

## 7.2 Prefetch governance
- Keep prefetch only for high-confidence navigation paths.
- Disable `onTouchStart` prefetch on expensive endpoints.
- Add cooldown/throttle to hover prefetch for dense nav regions.

## 7.3 Polling governance
- Tier intervals by volatility (hot/warm/cold data).
- Disable polling on hidden tabs or offscreen views where possible.
- Use manual invalidate after mutations instead of frequent global polling.

## 7.4 Shared normalization
- If hybrid must remain temporarily, use one shared response transformer to avoid server/client drift.

---

## 8) Prioritized Hotspots to Tackle First

1. `client/frontend-v2` sidebar prefetch fan-out:
   - `client/frontend-v2/src/app/(main)/platform/_components/sidebar/nav-main.tsx`
2. `client/frontend-v2` withdrawals pages (hybrid + polling):
   - `client/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx`
   - `client/frontend-v2/src/hooks/use-pending-withdrawals.ts`
3. `client/frontend-v2` onchain settings (3 SSR calls + polled hooks):
   - `client/frontend-v2/src/app/(main)/platform/account/onchain-settings/page.tsx`
4. `admin/frontend-v2` dashboard + mints/withdrawals/payouts hybrid routes:
   - `admin/frontend-v2/src/app/(main)/platform/dashboard/page.tsx`
   - `admin/frontend-v2/src/app/(main)/platform/mints/pending/page.tsx`
   - `admin/frontend-v2/src/app/(main)/platform/withdrawals/pending/page.tsx`
   - `admin/frontend-v2/src/app/(main)/platform/payouts/pending/page.tsx`

---

## 9) Bottom Line

For v2 (`client/frontend-v2`, `admin/frontend-v2`), backend’s complaint is valid in key areas:
- hybrid SSR/client fetch ownership,
- broad polling,
- aggressive hover/touch prefetch,
- cookie-forwarded server wrappers.

The correct response is not “backend is wrong,” and also not “everything is broken.”
The correct response is: we have identifiable hotspots, we can quantify them, and we can reduce load by enforcing single ownership per route and tightening prefetch/polling behavior.
