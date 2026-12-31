# FB-1 · Four new exercises: migration, database test, prototype
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] with [proto] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Add Chin-up, Kettlebell swing, Squat jump and Sit-up (unit `rep`) to `public.exercises` and to the prototype's list.
## Scenarios (test names, exact)
- Leader finds the four new exercises in the workout editor (specs/workout-library/spec.md) · new
## Contract (copied from design.md, D1)
Create `supabase/migrations/20261128003000_more_exercises.sql`:
```sql
-- Capability: workout-library (openspec/specs/workout-library/spec.md). Change add-exercises: Chin-up, Kettlebell swing, Squat jump and Sit-up join the exercise list.

do $$
begin
  if exists (select 1 from public.exercises where name in ('Chin-up', 'Kettlebell swing', 'Squat jump', 'Sit-up')) then
    raise exception 'exercise name already in the list' using errcode = 'P0001';
  end if;
end $$;

insert into public.exercises (id, name, unit) values
  ('chinup', 'Chin-up', 'rep'), ('kb_swing', 'Kettlebell swing', 'rep'),
  ('squat_jump', 'Squat jump', 'rep'), ('situp', 'Sit-up', 'rep');
```
No `on conflict`, no `update`, no `delete`: a taken id must fail the migration loudly. Do not edit any existing migration.
Prototype `EX` in `prototype/index.html` (search `const EX={`): add `chinup:{n:'Chin-up',u:'rep'}` right after the `pullup:{…}` entry, `kb_swing:{n:'Kettlebell swing',u:'rep'},squat_jump:{n:'Squat jump',u:'rep'}` right after the `squat:{…}` entry, and `situp:{n:'Sit-up',u:'rep'}` right after the `vup:{…}` entry. Do not touch the seed `ver`.
## Files
Create: `supabase/migrations/20261128003000_more_exercises.sql` · Edit: `supabase/tests/workouts.test.ts`, `prototype/index.html`, `demo/index.html` (regenerated, do not hand-edit) · Touch nothing else.
## Pattern to follow
`supabase/tests/workouts.test.ts` (the `describe('Requirement: Exercises with units', …)` block, the `g.db.as<…>(g.leader, …)` calls and the `assign` helper). Insert the new `describe('Requirement: Chin-up, Kettlebell swing, Squat jump and Sit-up are in the exercise list', …)` inside `describe('workout-library', …)`, after the closing of the `Requirement: Exercises with units` block and before `describe('Requirement: Combos'`. Test body:
1. `const rows = await g.db.as<{ id: string; name: string; unit: string }>(g.leader, \`select id, name, unit from public.exercises where id in ('chinup','kb_swing','squat_jump','situp') order by id\`);` and `expect(rows).toEqual([{ id: 'chinup', name: 'Chin-up', unit: 'rep' }, { id: 'kb_swing', name: 'Kettlebell swing', unit: 'rep' }, { id: 'situp', name: 'Sit-up', unit: 'rep' }, { id: 'squat_jump', name: 'Squat jump', unit: 'rep' }]);`
2. A leader assignment of the four: `await assign({ level: 'base' }, ['2026-11-27'], items([['main', 'chinup', 3, 5], ['main', 'kb_swing', 3, 10], ['main', 'squat_jump', 3, 10], ['main', 'situp', 3, 20]]));` it must not throw. Read how the other tests in the file check an assignment (the returned count or a query) and add the same assertion; use a day that the `assign` calls in the file already use for `level: 'base'` if `2026-11-27` is refused.
Update the first comment line of the file only if it lists requirements by name (it does not: leave it).
## Test setup
None to mock: `setupGroup('2026-11-26')` in the file's `beforeEach` runs all migrations in PGlite, so the new migration is applied by the test itself.
## Steps
1. Write the test named as the scenario; run it and see it fail (the four rows are missing). Commit: `test(FB-1): four new exercises`
2. Add the migration; run the test until green. Edit the prototype, then `export PATH=/usr/local/bin:$PATH && python3 scripts/build_demo.py && npm run build -w @calis/chakra-prototype`. Commits: `feat(FB-1): four exercises in the database` and `feat(FB-1): four exercises in the prototype and demo`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/db -- tests/workouts.test.ts` (if a hook times out, rerun this file alone: the machine is busy) · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Reach (for the prototype lines)
Open `demo/index.html` → sign in as the leader (the seeded Phi Le or Leo, whichever the prototype opens as the leader) → Giao bài → `Bài mới` → the exercise select of a row. Also the challenge form: Nhóm → Challenge → create.
## Acceptance (QE checks each line)
- [ ] The test `Leader finds the four new exercises in the workout editor` exists with that exact name and passes; the `test(FB-1)` commit comes before the `feat(FB-1)` commits; the other tests in `workouts.test.ts` still pass.
- [ ] `git diff --stat` lists only the migration, `workouts.test.ts`, `prototype/index.html` and `demo/index.html`.
- [ ] The migration has no `on conflict`, `update`, `delete` or `alter`, and its header comment is the first line.
- [ ] Clash is loud: in a scratch test or `psql`-less PGlite run, inserting the same migration twice (running its SQL a second time) fails with the P0001 `exercise name already in the list` message, and inserting a row with id `chinup` and another name fails with `duplicate key value`. QE reports how it checked; no change to the committed files for this.
- [ ] In `demo/index.html` the editor's exercise select lists `Chin-up`, `Kettlebell swing`, `Squat jump` and `Sit-up`, and picking one in a workout shows it with `rep`; `grep -c "Kettlebell swing" demo/index.html` is at least 1.
- [ ] Rebuilding the demo again leaves no diff.
## Rules that apply
- Business rules live in the database; a migration is always new, never an edit of an old one. Test names equal scenario names. CLAUDE.md › Prototype: the same change in the prototype, then demo and Chakra build; the 4th step (visual parity) runs once at integration.
