# Frontend Data Fetching: Response to Backend Feedback & Recommendation

**Date:** 2026-02-18  
**Context:** Backend team raised concerns about duplicate API usage, server load, and dual server/client fetching. This doc is the frontend assessment and recommended direction.

---

## 1. Are they right?

**Yes.** The feedback is valid.

- **Double (or more) calls per page:** The Network tab shows repeated requests for the same logical data—e.g. multiple `deposits?status=PENDING`, `mints?limit=20&offset=0...`, and RSC navigations (`pending?_rsc=...`, `completed?_rsc=...`, `initiated?_rsc=...`). That matches “double API calling for every page.”
- **Extra server pressure:** Each of those requests hits the backend. Duplicate or redundant calls directly increase load and “pressure on the server.”
- **Cookie on every request:** Request headers show the Cookie header on these calls. With server-side fetching we forward cookies from Next to the API on every server-rendered request as well, so we effectively double (or more) the number of authenticated requests per user action.
- **Duplicate surface area:** Maintaining both server fetch helpers (e.g. `*.server.ts`) and client hooks/API layers means two places to update for every endpoint or response change. That’s the “duplicate of functions” they mentioned and it does add slowness (maintenance, bugs, inconsistency).

So we are not “defending” the current pattern; we agree it’s a source of unnecessary load and complexity.

---

## 2. How we got here

The current setup comes from a common Next.js pattern:

- **Server Components** load initial data (so the first paint has content, no spinner).
- **Client Components** then use the same data via React Query with `initialData` and refetch in the background.

Intent was good: fast first paint + fresh data. In practice it led to:

- Server fetching on each navigation (RSC + our server helpers).
- Client then fetching again (or refetching) for the same resources.
- Cookie forwarding and two code paths (server + client) for the same APIs.

So the complaint is about the real outcome of this design, not a misunderstanding.

---

## 3. Recommendation: move to client-only fetching

For **client/frontend-v2** and **admin/frontend-v2** (authenticated platform/dashboard UIs), we recommend **relying on client-side fetching only** and removing the duplicate server-side data fetching for these APIs.

**Why this is acceptable and preferable here:**

| Concern | Client-only answer |
|--------|---------------------|
| SEO | Not relevant; these are behind login. |
| First load | A short loading state (skeleton/spinner) is normal and acceptable for dashboards. |
| Maintainability | One code path (client hooks + API layer). No `*.server.ts` for these flows, no cookie forwarding for initial data. |
| Consistency | Single transformation/parsing logic; no server/client drift. |
| Backend load | Fewer total requests per page (no server-side duplicate of the same calls). |
| Real-time / freshness | React Query (or equivalent) on the client handles refetch, cache, and invalidation in one place. |

**What we give up:**

- The “instant” first paint with data already in the first HTML (we show loading UI until the first client fetch completes).
- Any theoretical benefit of not sending cookies from the browser for that initial load (we’d still send cookies from the client, but we’d send them once per logical request instead of once from server and again from client).

We consider the trade-off (slightly slower first paint, clearer loading state) worth the gain in simplicity and the reduction in duplicate calls and server pressure.

---

## 4. How this addresses the screenshot and the complaint

- **“Double API calling for every page”**  
  With client-only, each logical piece of data (e.g. pending withdrawals, deposits, mints) is requested once from the client. No parallel server fetch for the same endpoint, so we avoid the repeated/canceled calls visible in the Network tab.

- **“So much pressure on the server”**  
  Fewer redundant requests per page and per navigation directly reduces pressure.

- **“Cookie on every request”**  
  We still send cookies from the browser for authenticated API calls, but we no longer add a second set of requests that also send cookies from the server. Net result: fewer cookie-bearing requests for the same data.

- **“Duplicate of functions / same update on client and server”**  
  We remove the server-side data-fetch layer for these flows. One place to change when an endpoint or response shape changes: the client API + hooks (and any shared types).

---

## 5. Scope and migration (high level)

- **In scope:** Authenticated platform/dashboard pages that today use both server fetch (e.g. `getXServer()`) and client hooks (e.g. `useX(initialData)`) for the same APIs—withdrawals (pending/completed), deposits, mints, redemptions, etc., in both **client/frontend-v2** and **admin/frontend-v2**.
- **Out of scope (for this decision):** Public/marketing pages and any endpoint that must be called only from the server for security or compliance reasons.
- **Migration direction:** Per feature (or per app), remove server-side data fetching for these dashboard APIs and have pages render a loading state while the client hook fetches. Delete or repurpose the corresponding `*.server.ts` usage so that the only caller of the backend is the client (via our API layer). No code implementation in this doc; this is the agreed direction for planning and implementation.

---

## 6. Summary

- We agree with the backend: the current “server + client” data fetching for the same resources causes duplicate API calls, extra server load, and unnecessary complexity (including cookie forwarding and duplicate logic).
- The Network screenshot is consistent with that: repeated and sometimes canceled calls for the same data, with cookies sent on the requests.
- We recommend moving to **client-only fetching** for these authenticated platform/admin UIs and treating the small UX trade-off (loading state on first load) as acceptable in return for simpler, single-path code and less pressure on the server.
- Next step is to plan and execute the migration (remove duplicate server fetches and rely on client-only) in both client and admin frontends, without changing backend contracts.
