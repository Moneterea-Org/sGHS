# Coolify deployment (website)

Build context must be the **repository root** so `pnpm-lock.yaml` and the monorepo workspace are available.

- **Build context / Base directory:** repository root (e.g. `.` or the root of the cloned repo)
- **Dockerfile path:** `apps/website/main/Dockerfile`

If the context is set to `apps/website/main`, the build will fail with: `"/pnpm-lock.yaml": not found`.
