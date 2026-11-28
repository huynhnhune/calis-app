## Context

The behaviour comes from the reviewed prototype; the decisions behind it are in `knowledge/decisions/`. Ten friends use the app, one of them is the leader. The web PWA ships first and an iOS app follows later, so rules must not live in a client.

## Goals / Non-Goals

**Goals:**
- Enforce every rule in Supabase Postgres (functions, row-level security) so all clients agree.
- Test every scenario automatically without Docker or a cloud account.
- Keep the stack free of monthly cost.

**Non-Goals:**
- Multiple groups per person, offline writes, payments, an admin console.
- Skill verification, penalties beyond a text label (open decisions).

## Decisions

1. **Rules in the database.** Writes that touch several tables or encode a rule go through `security definer` functions; tables have row-level security with no direct client writes unless a simple ownership policy is enough. Alternative considered: rules in a shared TypeScript package — rejected because Swift could not reuse it.
2. **"Today" is a database function.** `app_today()` returns the date in `Asia/Ho_Chi_Minh`. Tests override it with the `app.today` setting, which is honoured only for the `postgres` session user so clients cannot change it.
3. **Plans have history.** `member_plans` rows carry `effective_from`; a member's change is stored for tomorrow, a leader's for today. The effective plan for a day is the latest row on or before it, falling back to the level default.
4. **Daily log as JSON progress plus a snapshot.** `day_entries.progress` holds per-item `{done, skip}`; completion copies the items and progress into `snapshot`, which history reads.
5. **Feed events store kind and payload, not text.** The UI renders Vietnamese sentences; the database stays language-neutral and testable.
6. **Database tests on PGlite.** Postgres compiled to WebAssembly runs every migration in Node; a small shim provides Supabase's `auth.uid()`, `auth.users` and the `authenticated` role. Storage policies are kept in a separate migration that the test harness skips.
7. **Monorepo with npm workspaces.** `supabase` (migrations and database tests), `packages/domain` (pure TypeScript presentation logic), `apps/web` (React + Vite PWA, TanStack Query, Supabase client).

## Data model (summary)

`groups`, `profiles`, `memberships` (role, level), `invites` · `level_plans`, `member_plans`, `day_entries` · `group_schedule`, `sessions`, `rsvps`, `checkins` · `exercises`, `combos`, `lessons`, `lesson_items` · `assignments`, `assignment_items` · `photos`, `feed_events`, `reactions`, `comments`, `pokes` · `challenges`, `challenge_members`, `challenge_entries` · `fitness_tests`, `body_metrics`, `skill_progress` · `push_subscriptions`, `notification_queue`.

## Risks / Trade-offs

- PGlite differs from hosted Postgres in extensions and storage → keep SQL to core features; run the same migrations against the dev Supabase project before release.
- Strength Score can reveal body weight indirectly → it is returned only to the member and the leader, and not to the leader when the member hides body metrics.
- `app.today` override could be abused → honoured only for the `postgres` session user.

## Open Questions

- Skill verification option (A/B/C) — the schema keeps `verified_by`.
- Final penalty texts and real member levels — data, not code.
- Two cloud Supabase projects and the private repository — infrastructure, not behaviour.
