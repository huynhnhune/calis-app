## Context

Small change, no SA run: the TL wrote this design from the code. The BR (`proposal.md`, `specs/workout-library/spec.md`, one scenario) is approved by the stakeholder's own message of 2026-12-31. The list is the table `public.exercises (id text primary key, name text not null, unit in ('rep','s'))`, seeded in `supabase/migrations/20261128000400_workouts.sql:9-16`. Both APIs read it with `select id, name, unit from exercises order by name` (`supabaseApi.ts`, `local/localApi.ts:289`); trial mode runs the same migrations in PGlite. The prototype keeps its own copy, the constant `EX` in `prototype/index.html` (lines 725-728).

## Decisions

### D1. The migration
New file `supabase/migrations/20261128003000_more_exercises.sql` (the last one is `20261128002900_rep_entry_limit.sql`). Header comment in the others' style: `-- Capability: workout-library (openspec/specs/workout-library/spec.md). Change add-exercises: Chin-up, Kettlebell swing, Squat jump and Sit-up join the exercise list.`

Ids (checked free in `supabase/`, `apps/web/src`, `packages` and the prototype), snake_case like the existing `band_pull` and `mu_neg`:

| id | name | unit |
|---|---|---|
| `chinup` | `Chin-up` | `rep` |
| `kb_swing` | `Kettlebell swing` | `rep` |
| `squat_jump` | `Squat jump` | `rep` |
| `situp` | `Sit-up` | `rep` |

Safe on live data and loud on a clash:
- One plain `insert into public.exercises (id, name, unit) values (…)`, with no `on conflict`: a taken id raises `duplicate key value violates unique constraint "exercises_pkey"` and the whole migration rolls back. No `update`, `delete` or `alter`: existing rows and everything pointing at them stay as they are.
- Before the insert, a `do $$ … $$` guard raises if any of the four names is already used by another id (`name` has no unique constraint, so a clash on the name would otherwise pass silently and show the same name twice in the lists): `if exists (select 1 from public.exercises where name in ('Chin-up','Kettlebell swing','Squat jump','Sit-up')) then raise exception 'exercise name already in the list' using errcode = 'P0001'; end if;`
- No weight column exists, so `Kettlebell swing` records none, like every exercise.
- Production: applied with the rest of the change's release (`supabase db push --remote=ofhttmwfnhuoyytzirlq` after `--dry-run`) and asked first, per CLAUDE.md › Git. Existing web and iPhone builds read the table, so they show the four with no new build.

### D2. The tests
- Database: in `supabase/tests/workouts.test.ts`, a new `describe('Requirement: Chin-up, Kettlebell swing, Squat jump and Sit-up are in the exercise list', …)` inside `describe('workout-library', …)`, between the `Requirement: Exercises with units` block and the `Requirement: Combos` block, with one test named exactly `Leader finds the four new exercises in the workout editor`. It (a) reads `select id, name, unit from public.exercises where id in ('chinup','kb_swing','squat_jump','situp') order by id` as `g.leader` and expects the four rows with the names above and unit `rep`, and (b) assigns a workout holding the four, through the file's own `assign` helper, as the leader and expects it to succeed (the way the other tests of that file assert an assignment).
- Screen: no test in `assign.test.tsx`. The editor builds its select from `api.exercises()`; the screen test mocks `api.exercises` with a fixed list, so a test there would only prove that the screen lists what the mock returns, never that the database has the rows. The scenario's real content (the four exist, unit `rep`, assignable) is the database test; the screen path is exercised unchanged by the existing tests, and the trial-mode check at integration shows the four in the editor select.

### D3. The prototype
`EX` in `prototype/index.html` (not stored in `localStorage`: the saved state `S` holds sample data only, `ver:14`) gets four entries, so no seed `ver` bump: `chinup:{n:'Chin-up',u:'rep'}` after `pullup`, `kb_swing:{n:'Kettlebell swing',u:'rep'}` and `squat_jump:{n:'Squat jump',u:'rep'}` after `squat`, `situp:{n:'Sit-up',u:'rep'}` after `vup`. The prototype lists `EX` in insertion order (`Object.entries(EX)`), not by name; the app sorts by name, and the order inside a select is not part of the scenario. Then `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype`.

### D4. Other places checked
`packages/domain` (`format.ts` only formats names it is given), `apps/web/e2e` (no exercise count; it picks `Pull-up`, `Band pull-apart` by name), `apps/web/src/features/assignments/assign.test.tsx` (mocks its own list), `supabase/tests` (no test counts the table) and `knowledge/product/overview.md` (names the capability, not the rows): none must change. The overview and log get a line at close.

## Invariants

None: a one-time insert of reference rows, no second writer.

## Manual checks

- M1. After the migration reaches `calis-prod`, the leader opens `Bài mới` and sees the four names with the existing ones, sorted by name.
