# FB-1 · Migration: a consistency target within the days
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 1.1–1.4 · Depends on: none
## Goal
Make `create_challenge` and `update_challenge` refuse a consistency target above the challenge's days, and keep older challenges editable.
## Scenarios (test names, exact)
- **Target equal to the days is allowed** (specs/challenges/spec.md) · new
  - **WHEN** the leader creates a consistency challenge over 31 days with the target 31
  - **THEN** the challenge is saved with the target 31
- **Database refuses a target above the days** (specs/challenges/spec.md) · new
  - **WHEN** a consistency challenge over 31 days with the target 40 is sent to the database, or a new target of 40 for an upcoming 31-day consistency challenge
  - **THEN** the request is refused with `Mục tiêu không được lớn hơn số ngày của challenge.` and nothing is saved
- **Older challenge with a larger target keeps it** (specs/challenges/spec.md) · new
  - **GIVEN** a running consistency challenge created before this change runs 30 days with the target 35
  - **WHEN** Phi Le changes only its name and taps `Lưu thay đổi`
  - **THEN** the new name is saved and the target is still 35

Notes:
- "Database refuses a target above the days": ONE test named exactly so, asserting the create path (31 days, target 40) and the edit path (a new target 40 for an upcoming 31-day consistency challenge); the message is the raw one above; nothing is saved (no new row, the stored target is unchanged, `version` unchanged).
- "Target equal to the days is allowed": create over 31 days with target 31 succeeds; also an edit whose result is exactly equal succeeds (`{end_day}` shortening to 26 days with target 26 stored).
- "Older challenge with a larger target keeps it": insert the row with `g.db.admin` (a consistency challenge, start 5 days ago, 30 days, target 35: copy the column list from `supabase/migrations/20261128000700_challenges.sql`; `group_id` is `g.id`, `created_by` the leader); then `update_challenge` as the leader with `{name: 'Mới'}` and the stored version: the name is saved, target still 35.
## Contract (copied from design.md, only what this FB needs)
### Database: new migration `supabase/migrations/20261128002800_challenge_target_within_days.sql`

Header: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-polish: a consistency target may not exceed the challenge's days.`

1. `create or replace function public.create_challenge(p jsonb) returns uuid`: the body of `20261128002200_challenge_checkin_grid.sql:26-41`, unchanged, plus one check right after the whole-days check:
   ```sql
   if t = 'consistency' and tg > (p->>'end_day')::date - (p->>'start_day')::date + 1 then
     raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
   end if;
   ```
2. `create or replace function public.update_challenge(p_id uuid, p_version int, p jsonb) returns int`: the body of `20261128002600_edit_challenge.sql:32-117`, unchanged, plus one check right after the `target in whole days` check (`:93-96`):
   ```sql
   if ('type' = any(changed) or 'target' = any(changed) or 'start_day' = any(changed) or 'end_day' = any(changed))
      and n.type = 'consistency' and n.target > n.end_day - n.start_day + 1 then
     raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
   end if;
   ```
3. No `grant` or `revoke`: `create or replace` keeps the grants of both functions (`update_challenge`: `002600:137-138`; `create_challenge`: the default). No other function, table or policy changes.

Safe to apply before the new web, and with older clients running:
- Both signatures and return types are unchanged.
- A request the old rule accepted is refused only when its consistency target exceeds its days.

### D1. The target rule lives in both functions, not in a table constraint
A check constraint `type <> 'consistency' or target <= end_day - start_day + 1` would fail on existing rows whose target is larger. Added `not valid`, it would still be checked on every later `update` of such a row, including a name-only edit, which the stakeholder wants to keep ("Challenge đã có sẵn không bị thay đổi").
- **`create_challenge`:** checks every consistency challenge.
- **`update_challenge`:** checks only when `type`, `target`, `start_day` or `end_day` is among the changed fields. A running challenge refuses those changes earlier (step "started"), so an older running challenge can always be renamed.
- **Rejected:** a trigger. It hides the rule from the two functions that already own every other challenge rule.

### D2. One database message, unknown to older mappers on purpose
`a consistency target cannot be more than the days of the challenge` (P0001).
- The new `errorText` maps it to `Mục tiêu không được lớn hơn số ngày của challenge.`
- It contains none of the keys an older client maps (`target in whole days`, `not running`, `has ended`, `reason`, `before photo`, `only the leader`, `expired`, …). An older client therefore shows its generic `Có lỗi xảy ra, thử lại sau nhé.` rather than a wrong reason, and nothing is saved.
## Files
Create: `supabase/migrations/20261128002800_challenge_target_within_days.sql`, `supabase/tests/challenge-polish.test.ts` · Edit: `supabase/tests/edit-challenge-invariants.test.ts` (only the function `create`: the consistency target becomes `Math.min(2 + Math.floor(r.rnd() * 4), end - start + 1)`; one `rnd()` call as before, so every seeded sequence stays the same) · Touch nothing else. **`20261128002600_edit_challenge.sql` and `20261128002700_rejoin_before_photo.sql` are in production and stay untouched.**
## Pattern to follow
`supabase/migrations/20261128002600_edit_challenge.sql` lines 32-117 (copy the whole `update_challenge` body and add the one check) and `supabase/migrations/20261128002200_challenge_checkin_grid.sql` lines 26-41 (`create_challenge`). Tests: `supabase/tests/edit-challenge-edit.test.ts`.
## Test setup
- Imports and helpers as in `supabase/tests/edit-challenge-edit.test.ts`: `vitest`, `{ TestDb, rejects } from './harness'`, `{ Group, setupGroup } from './fixtures'`; `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`; copy its `challenge(type, start, end, extra)`, `day(n)`, `versionOf`, `rowOf`, `updateAs` helpers (read the file; they call `create_challenge` and `update_challenge`).
- `g.db.as(user, sql, params)` runs as that user; `g.db.admin(sql, params)` reads or writes any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day.
- A database test asserts the RAW message: `rejects(promise, 'a consistency target cannot be more than the days of the challenge')`; the Vietnamese text is the web mapper's job (FB-2).
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/challenge-polish/FB-1 change/challenge-polish` (agent worktrees start from `origin/main`; the branch MUST start from `change/challenge-polish`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(challenge-polish)` commits.
1. Write `supabase/tests/challenge-polish.test.ts` (header `// spec: challenges (Consistency target within the challenge's days) — change challenge-polish`) with the 3 scenario tests, the 4 trigger tests and the 2 extra tests below. Run it: the refusal tests fail (no rule yet). Commit: `test(FB-1): consistency target within the days`
   - The rule on edit has FOUR triggers; a test for each, titles exact, each changing ONLY that one field of an upcoming challenge (stored value valid, the result above the days) and expecting the raw refusal:
     - `Edit rule triggers on a new type (database)`: a `total` challenge, 31 days, target 40 stored; patch `{type: 'consistency'}` only.
     - `Edit rule triggers on a new target (database)`: consistency, 31 days, target 26; patch `{target: 40}`.
     - `Edit rule triggers on a new start day (database)`: consistency, 31 days, target 26; patch `{start_day}` so it runs 20 days.
     - `Edit rule triggers on a new end day (database)`: the same, patch `{end_day}` so it runs 20 days.
   - Extra: `Create refuses a consistency target above the days (database)` is NOT needed (the scenario test covers it); instead `Other types ignore the days (database)`: a `total` challenge with target 500 over 3 days is created and edited without refusal.
   - Three more tests added after QE (titles exact, in `challenge-polish.test.ts`): `Older challenge with a larger target keeps it (upcoming, database)` (an upcoming consistency challenge, target 40 over 31 days, inserted directly: a rename keeps target 40; moving the end by one day is refused with the target rule and leaves end day, target and version unchanged), `Database refuses a target above the days for the vice lead` (a vice lead sets target 40 on a 31-day challenge: refused, target 26 and version unchanged), `A member gets the permission error before the target rule` (a plain member sending target 40 gets `only the leader can do this`, nothing changes).
2. Write the migration (both functions, one check each, as the Contract says). Run the file until green. Run the invariants file and the regression files one at a time. Run `npm run typecheck`. Commit the invariants edit with the migration: `feat(FB-1): consistency target within the days`
3. Mutation proof (temporary edits of the new migration, never committed; restore with `git checkout -- <file>` or by re-copying): remove, one at a time, (a) the check in `create_challenge`, (b) the `'type' = any(changed)` side, (c) the `'target' = any(changed)` side, (d) the `'start_day' = any(changed)` side, (e) the `'end_day' = any(changed)` side, (f) change `>` to `>=` in the edit check. Each must turn a NAMED test red (a: the scenario test; b-e: its trigger test; f: `Target equal to the days is allowed`). Write the six `mutation → red test title` lines in your report. If one stays green, stop and tell the TL.
## Commands
Test: `npm test -w @calis/db -- tests/challenge-polish.test.ts` · Also: `npm test -w @calis/db -- tests/edit-challenge-invariants.test.ts` (it takes minutes under load) · Type check: `npm run typecheck` · Lint: none (no linter)
Regression, one at a time, after the migration is green (they create consistency challenges and edit them): `npm test -w @calis/db -- tests/challenge-checkin-grid.test.ts`, `tests/edit-challenge-core.test.ts`, `tests/edit-challenge-edit.test.ts`, `tests/edit-challenge-versions.test.ts`, `tests/edit-challenge-cancelled.test.ts` (each as `npm test -w @calis/db -- tests/<file>`).
## Acceptance (QE checks each line)
- [ ] `challenge-polish.test.ts` has the 3 scenario tests, the 4 `Edit rule triggers on …` tests and `Other types ignore the days (database)`; all pass.
- [ ] The migration file is `20261128002800_challenge_target_within_days.sql` with the Contract's header; `git diff --stat change/challenge-polish...HEAD` lists exactly the migration, the new test file and `edit-challenge-invariants.test.ts`; `002600` and `002700` are untouched.
- [ ] The migration re-creates only `create_challenge` and `update_challenge` (same signatures and return types) and has no `grant` or `revoke`.
- [ ] Mutation proof: QE repeats the six mutations (a–f); each is red by its named test; the tree is clean afterwards.
- [ ] The five regression files and the invariants file pass (a timeout: rerun alone); `npm run typecheck` is green.
- [ ] The `create` change in the invariants file keeps one `r.rnd()` call (`git diff` shows the `Math.min` only).
## Rules that apply
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO. Each test file starts with its `// spec:` header.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what neighbouring files already have (a one-line `/** */` on an exported function is fine).
- Before adding a CSS class name, `grep -rn "<name>" apps/web/src prototype/index.html`: it must find nothing (`date-row` and `group-cover-count` were checked on 2026-12-29).
- A layout check measures the rendered box (`getBoundingClientRect`, `scrollWidth`) and is seen RED before the fix; a screenshot is opened and compared with the sentence of the spec, and says whether a value is cut inside a date or select field.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
- Trial state survives a reload inside one browser context (checked 2026-12-29): do not assume a reload re-seeds; a fresh seed needs a new context. A dev server on another port needs `--bypass-lock`.

