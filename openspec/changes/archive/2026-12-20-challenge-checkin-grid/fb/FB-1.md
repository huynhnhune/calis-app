# FB-1 · Database: challenge_days and the consistency target
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Add the SQL function `challenge_days` and the consistency-target check in `create_challenge`, with database tests for every scenario that has a DB layer.
## Scenarios (test names, exact; file `supabase/tests/challenge-checkin-grid.test.ts`; text in `openspec/changes/challenge-checkin-grid/specs/challenges/spec.md`)
All are `new`. Use each name as the `it(...)` title.
- One cell per challenge day: 23 rows, `n` 1..23, days ascending
- Checked-in days and missed days: `checkinDays` for days 1-12 on a challenge started 13 days ago; days 1-12 `done`, day 13 `missed`
- Today before check-in and upcoming days: same data; day 14 `today_open`, days 15-23 `upcoming`
- Checked cells match the day count: 30-day 75% challenge, 2 `done` cells = `commit_progress(...).done` = 2
- Days before joining show as missed: Leo joins (before photo) on day 3 of a challenge started two days ago
- Upcoming challenge has no today cell: all `upcoming`
- Ended challenge has no today cell: `checkinDays` 20 of 30; challenge ended yesterday
- Today follows Vietnam time: `set app.today = ''` and `set timezone = 'UTC'`; the `today_*` row's day equals `(now() at time zone 'Asia/Ho_Chi_Minh')::date`. (Manual check M1 at 00:30 is for the integration QE, not a test.)
- Check-in marks today in the grid: `log_challenge`, then the day is `today_done`
- Checked-in today survives reload: a fresh `challenge_days` call after `log_challenge` returns `today_done`
- Grid shows only my own days: Nhật's entry does not change Đông's rows
- Member who has not joined sees no grid: `challenge_days` raises `join the challenge first`
- Consistency challenge shows the grid: days 1 and 3 done, 2 and 4 missed, 5 today; also assert `count(*) filter (where state in ('done','today_done'))` = the caller's `challenge_ranking(p_id).value`
- Rejoining keeps earlier check-ins: pin day 1, 2: `log_challenge`; day 2: `leave_challenge`; day 5: `join_challenge`, then states
- Total challenge shows no grid: raises `this challenge has no check-in days`
- Create consistency challenge with a target: saved `target = 26` (already holds: the old `create_challenge` passes it, so its test may be green before the feat)
- Consistency challenge without a target is rejected: target null, 0 and 2.5 each raise; `count(*)` of `challenges` unchanged
(Their UI and e2e layers belong to FB-4, FB-5 and FB-6.)
## Contract (copied from design.md)
New migration `supabase/migrations/20261128002100_challenge_checkin_grid.sql`. Header line: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-checkin-grid: check-in day grid, consistency target.`

`public.challenge_days(p_id uuid)` returns `table (n int, day date, state text)`, one row per day from `start_day` to `end_day`, ordered by `day`; `n` runs 1..N. `state`: `upcoming` when `day > app_today()`; `today_done`/`today_open` when `day = app_today()` with/without the caller's entry; `done`/`missed` when `day < app_today()` with/without the caller's entry. Only the caller's (`auth.uid()`) entries count.
Errors: `P0002 'challenge not found'` (from `challenge_in_my_group`); `P0001 'this challenge has no check-in days'` (type `total` or `progress`); `P0001 'join the challenge first'` (no `challenge_members` row with `left_at is null`). `stable security invoker`; no grant/revoke.
```sql
create function public.challenge_days(p_id uuid)
returns table (n int, day date, state text)
language plpgsql stable security invoker set search_path = public as $$
#variable_conflict use_column
declare c challenges := challenge_in_my_group(p_id); t date := app_today();
begin
  if c.type not in ('commit', 'consistency') then
    raise exception 'this challenge has no check-in days' using errcode = 'P0001';
  end if;
  if not exists (select 1 from challenge_members m
                  where m.challenge_id = c.id and m.user_id = auth.uid() and m.left_at is null) then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  return query
    select (d.d - c.start_day + 1)::int, d.d,
           case when d.d > t then 'upcoming'
                when d.d = t then case when e.day is null then 'today_open' else 'today_done' end
                when e.day is null then 'missed' else 'done' end
      from (select g::date as d from generate_series(c.start_day::timestamp, c.end_day::timestamp, interval '1 day') g) d
      left join challenge_entries e on e.challenge_id = c.id and e.user_id = auth.uid() and e.day = d.d
     order by d.d;
end $$;
```
`public.create_challenge(p jsonb) returns uuid`: `create or replace` with the same signature and body as in `supabase/migrations/20261128000700_challenges.sql`, plus: `tg numeric := (p->>'target')::numeric;` in `declare` after `t`, and before the insert `if t = 'consistency' and (tg is null or tg <= 0 or tg <> trunc(tg)) then raise exception 'a consistency challenge needs a target in whole days' using errcode = 'P0001'; end if;`. A non-numeric target fails the cast (`22P02`). Leader-only as before. Copy the existing body from that migration; do not change anything else in it.
## Files
Create: `supabase/migrations/20261128002100_challenge_checkin_grid.sql`, `supabase/tests/challenge-checkin-grid.test.ts` · Edit: none · Touch nothing else.
(About 200 lines: one migration plus 17 DB tests, kept in one FB because the tests share one fixture file. The SA ran this SQL in PGlite on 2026-12-19.)
## Pattern to follow
`supabase/tests/challenges-notifications.test.ts`: copy its imports, `setupGroup`, and the helpers `challenge`, `beforePhoto`, `progress`, `checkinDays`. Header of the new test file: `// spec: openspec/changes/challenge-checkin-grid/specs/challenges/spec.md (Check-in day grid, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — "today" is 2026-12-19.` Use `setupGroup('2026-12-19')`. No mocks.
## Test setup
Real PGlite with all migrations (no mocks). In every query select `n, day::text as day, state` from `challenge_days`: without the cast the PGlite test harness returns a JS `Date`.
## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-1): challenge_days and consistency target`
2. Write the migration; run until green. Commit: `feat(FB-1): challenge_days and consistency target`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/db -- tests/challenge-checkin-grid.test.ts` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
A timeout on the first test is not a verdict: rerun that file alone.
## Acceptance (QE checks each line)
- [ ] Every scenario above has an `it` with its exact name; the test commit comes before the feat commit.
- [ ] Test run prints 17 passed, 0 failed for `challenge-checkin-grid.test.ts`.
- [ ] Only the two files in Files changed (`git diff --stat change/challenge-checkin-grid...HEAD`).
- [ ] The migration has the header line and the function body equals the Contract.
- [ ] `create_challenge` body differs from the one in `20261128000700_challenges.sql` only by the `tg` variable and the one `if` (diff them).
- [ ] The old tests still pass: `npm test -w @calis/db -- tests/challenges-notifications.test.ts`.
## Rules that apply
- Business rules live in the database; a new migration, never an edit of an old one.
- `app_today()` is `Asia/Ho_Chi_Minh`; tests pin it with `app.today`.
- No `.skip` / `.only`, no debug output.
