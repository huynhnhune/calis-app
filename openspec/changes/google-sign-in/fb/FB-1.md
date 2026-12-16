# FB-1 · Leader handover and access proofs
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 1.1–1.4 · Depends on: none

## Goal
Add the owner-only `hand_over_leader` function and a database test file that proves the signed-in non-member, the signed-out visitor, joining and the leader handover.

## Scenarios (test names, exact)
Every test name is the scenario name below. Test file header (first lines):
`// spec: membership (Access only for members, Sign out, Leader signs in with Google, Joining with a code) — change google-sign-in`
- Signed-in non-member reads no group data (specs/membership/spec.md)
- Signed-out visitor reads no group data (specs/membership/spec.md)
- Signed-out session cannot read group data (specs/membership/spec.md)
- Leader's Google account becomes the leader (specs/membership/spec.md)
- Invalid code shows a Vietnamese message (specs/membership/spec.md; the database half only)
- Replaced code is rejected as invalid (specs/membership/spec.md)
- Joining without signing in is rejected (specs/membership/spec.md)
- One code lets several people join (specs/membership/spec.md)

What each test does (design.md, Scenario → test):
- Signed-in non-member reads no group data: a non-member account reads `memberships`, `profiles` (other than self), `assignments`, `sessions`, `challenges`, `feed_events` and `day_roster('2026-11-26')`: 0 rows each, while a member sees ≥ 1 of each. Data for the reads: one `add_session`, one `assign_workout`, one `create_challenge` and the feed event from `cancel_session`, with arguments copied from `park-sessions.test.ts`, `workouts.test.ts` and `challenges-notifications.test.ts`.
- Signed-out visitor reads no group data: the same reads with `db.anon`: 0 rows each.
- Signed-out session cannot read group data: after the member's reads succeed, the same reads with `db.anon` return 0 rows.
- Leader's Google account becomes the leader: `setupGroup()` (old leader), new account, `db.admin('select public.hand_over_leader($1,$2,$3)', [group, google, 'Phi Le'])`: new account `role = 'leader'`, exactly one leader row, old account `member`, the new leader can `create_invite()`. Also: `db.as(member, …hand_over_leader…)` and `db.anon(…)` are rejected (`permission denied`); unknown group → `no such group`; unknown account → `no such account`; a second call changes nothing.
- Invalid code shows a Vietnamese message: `join_group('LVT-ZZZZ', 'Leo')` → `invite code is invalid`, no row.
- Replaced code is rejected as invalid: code A, then code B, join with A → `invite code is invalid`, no row.
- Joining without signing in is rejected: `db.anon('select public.join_group($1, $2)', [code, 'X'])` → `sign in first`; memberships count unchanged.
- One code lets several people join: two accounts join with the same code: both `member`/`base`.

## Contract (copied from design.md, only what this FB needs)
`supabase/migrations/20261128002000_leader_handover.sql`

Header comment: `-- Capability: membership (openspec/specs/membership/spec.md). Change google-sign-in: the leader's Google account.`

`public.hand_over_leader(p_group uuid, p_new_leader uuid, p_display_name text) returns void`
- `language plpgsql security definer set search_path = public`.
- Callable only by the owner: `revoke execute on function public.hand_over_leader(uuid, uuid, text) from public, anon, authenticated;` (same as `bootstrap_group`).
- Steps, in this order, in one transaction:
  1. `if not exists (select 1 from groups where id = p_group)` → `raise exception 'no such group' using errcode = 'P0001'`.
  2. `if not exists (select 1 from auth.users where id = p_new_leader)` → `raise exception 'no such account' using errcode = 'P0001'`.
  3. `if exists (select 1 from memberships where user_id = p_new_leader and group_id <> p_group)` → `raise exception 'already a member of another group' using errcode = 'P0001'`.
  4. `insert into profiles (id, display_name) values (p_new_leader, p_display_name) on conflict (id) do update set display_name = excluded.display_name;` (as `bootstrap_group`; the `check` on `display_name` length applies).
  5. `update memberships set role = 'member' where group_id = p_group and role = 'leader' and user_id <> p_new_leader;`
  6. `insert into memberships (group_id, user_id, role, level) values (p_group, p_new_leader, 'leader', 'adv') on conflict (group_id, user_id) do update set role = 'leader';` (a new leader starts at `adv` as in `bootstrap_group`; an existing member keeps their level).
- Calling it twice with the same account changes nothing the second time.
- `join_group`, `bootstrap_group` and every policy are unchanged. No table, column, index or policy change.

`supabase/tests/harness.ts`, add to `TestDb`:
```ts
/** Runs SQL as a request without a signed-in user (the anon role), with row-level security enforced. */
async anon<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]>
```
Same body as `as()` but sets `request.jwt.claim.sub` to `''` and `set role anon`.

`supabase/seed.sql`: its header comment changes from "first sign-in of the leader's account" to "first Google sign-in of the leader's account" and adds the `hand_over_leader` line for an existing group (`select public.hand_over_leader((select id from public.groups limit 1), '<google account id>', 'Phi Le');`). No data statements change.

## Files
Create: `supabase/migrations/20261128002000_leader_handover.sql`, `supabase/tests/google-sign-in.test.ts`
Edit: `supabase/tests/harness.ts`, `supabase/seed.sql` (header comment only)
Touch nothing else. (No other migration, no policy, no other test file.)

## Pattern to follow
- Migration: `bootstrap_group` in `supabase/migrations/20261128000100_membership.sql` (same security definer, `set search_path`, revoke line, profile insert, membership insert).
- Test file: `supabase/tests/membership.test.ts` and `setupGroup` in `supabase/tests/fixtures.ts` (per-test PGlite, `db.as`, `db.admin`, error assertions).
- `anon()`: copy `as()` in `supabase/tests/harness.ts`.
- Data for reads: `supabase/tests/park-sessions.test.ts` (`add_session`, `cancel_session`), `workouts.test.ts` (`assign_workout`), `challenges-notifications.test.ts` (`create_challenge`).

## Steps
1. Add `anon()` to the harness. Write the eight tests named as the scenarios in `supabase/tests/google-sign-in.test.ts`; run them. The `hand_over_leader` test fails (function missing); the read and join tests may already pass because no RLS change is needed. Commit: `test(FB-1): google sign-in access and leader handover`
2. Write the migration and the seed header edit. Run until all green. Commit: `feat(FB-1): hand_over_leader`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/db -- tests/google-sign-in.test.ts tests/membership.test.ts`
Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
A timeout on the first test of a file is not a verdict: rerun that file alone (CLAUDE.md, Environment quirks).

## Acceptance (QE checks each line)
- [ ] The eight tests exist in `supabase/tests/google-sign-in.test.ts`, each named exactly as its scenario, and the file starts with the `// spec:` header above.
- [ ] The `test(FB-1)` commit comes before the `feat(FB-1)` commit.
- [ ] `hand_over_leader` called by `db.as(member, …)` and by `db.anon(…)` fails with `permission denied`; called by `db.admin` it succeeds.
- [ ] After the handover, `select count(*) from memberships where group_id = <group> and role = 'leader'` is 1, the old leader is `member`, the new account is `leader`; a second call leaves both rows as they were.
- [ ] Unknown group → `no such group`; unknown account → `no such account`.
- [ ] The non-member and the anon reads return 0 rows for every table listed, and the member reads return at least 1 row for each (so the 0 is not an empty fixture).
- [ ] `git diff --stat` lists only the four files under Files; the diff in `seed.sql` is comments only.
- [ ] `membership.test.ts` still passes unchanged.
- [ ] No `.skip`, `.only`, `console.log`.

## Rules that apply
- Migrations are always new files; never edit an earlier migration (CLAUDE.md, Folders).
- Business rules live in the database; this FB adds no client code.
- Project state (2026-12-16): no Supabase project and no group exist yet, so the stakeholder's first leader step is `bootstrap_group` with the Google account's id (O3 step "no group yet"). `hand_over_leader` is still built and tested here as the design says, but it is not a manual precondition.
- No secret, no `.env` file, no real Google account id in the repo.
- The Supabase and Google settings S1–S5 and the one-time SQL O1–O3 (design.md, Contract) are the stakeholder's manual work. This FB does not run them.
