## Context

`supabase/tests/harness.ts` already runs every migration in PGlite with `shim.sql` standing in for Supabase Auth. The app reaches the backend only through the `Api` interface.

## Decisions

- **Same SQL, different transport.** `localApi` implements `Api` with SQL against PGlite. Each call runs in a transaction that sets `request.jwt.claim.sub` and `role authenticated`, so row-level security and every security-definer rule apply as in production. Reads that use PostgREST embedding in `supabaseApi` are written as SQL with `json_agg`.
- **Bundling.** `import.meta.glob('…/supabase/migrations/*.sql', { query: '?raw' })` loads migrations at build time; files matching `supabase_only` are skipped. PGlite is imported dynamically, and `import.meta.env.VITE_LOCAL_DB` is a build-time constant, so production bundles contain neither.
- **Photos in trial mode.** `uploadPhoto` runs the real `resizePhoto` and keeps the blob in memory; `photoUrl` returns an object URL.
- **Seed.** Phi Le (leader) and nine members with levels, a park session today at 18:00, a lesson assigned for today to every level, and "Core 30 ngày" running.
- **Who am I.** `?as=<name>` picks the member at start; the trial bar switches member and clears the query cache.
- **Playwright.** Chromium, 390×844 touch viewport, the Vite dev server in trial mode as `webServer`. Layout checks run at 360px.

## Risks / Trade-offs

- `localApi` duplicates the read mapping of `supabaseApi`; both are typed against `Api`, and the Supabase path is checked by hand on the dev project.
