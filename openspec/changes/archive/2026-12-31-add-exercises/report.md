# Report: add-exercises
Date: 2026-12-31 · Branch: change/add-exercises (on top of change/photo-download) · Result: ✅ in production (migration `20261128003000` on calis-dev and calis-prod since 2026-12-31 09:00, merged into `main` and pushed the same morning); iPhone build 0.5.2 (4) uploaded to App Store Connect 08:53; checks on real phones still open
Models: Team Lead Opus 5.6 · PO Opus 5.5 medium · SA none (small-change lane) · TL Sonnet 5.5 medium · dev Haiku 5.5 low · QE Haiku 5.5 low · overrides: none known (no `[auto]` lines in the status file; models from the definitions)

## What users see change
- The exercise list has four more exercises, each counted in `rep`: `Chin-up`, `Kettlebell swing`, `Squat jump` and `Sit-up`. They appear sorted by name in the workout editor, lessons, combos and challenge forms. Existing workouts, lessons, combos, challenges and logs are unchanged. No weight is recorded.

## BR (PO): scenarios
| Scenario | Test | Result |
|---|---|---|
| Leader finds the four new exercises in the workout editor | `supabase/tests/workouts.test.ts` | passed |
Stakeholder approval: his own message of 2026-12-31 ("có, thêm 4 bài đó vào danh sách bài tập cùng lúc nút \"tải về\" đưa build lên test flight 1 lần"). Spec review (SA): none.

## EA (TL, `design.md`): key decisions
- Ids `chinup`, `kb_swing`, `squat_jump`, `situp`; migration `20261128003000_more_exercises.sql` with a plain insert (a taken id fails loudly with `exercises_pkey`) and a guard that raises P0001 `exercise name already in the list`, because `exercises.name` has no unique constraint.
- No screen test: `assign.test.tsx` mocks the list, so it could only prove the screen shows what the mock returns. The database test checks the four rows with unit `rep` and that a leader can assign them.
- Prototype `EX` gets the four entries (not stored in localStorage, so no seed `ver` bump); demo and Chakra build rebuilt.

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model (dev · QE) |
|---|---|---|---|---|---|
| FB-1 migration, test, prototype | dev-1 | qe-1 | 0 | 061f367 | Haiku 5.5 low · Haiku 5.5 low |

## Testing (QE)
- FB-1: `workouts.test.ts` 14/14, type check 0; the clash check failed loudly both ways (P0001 for a used name, duplicate key for a used id); demo rebuild leaves no diff; in trial mode the leader assigned all four and the day card named them. `9eac5af` only adds a base member to the fixture.
- Final suite on the commit that holds both changes: `npm run check` exit 0 (knowledge 45 files 0 problems, OpenSpec 15/15, type check green, web 404/404 in 41 files, domain 22/22, database 289/289 in 23 files), Playwright 69/69 with 3 workers in 2.0 min, visual comparison included; 2026-12-31 08:56 to 08:59 on 51bc18c. The suite of 2026-12-31 08:31 on 946b345 (photo-download only) is in that change's report.

## Review and merge (TL)
- No defects found in review. Escaped defects: none.

## Open items and risks
- Migration `20261128003000` applied to calis-dev and calis-prod at 09:00 on 2026-12-31, after a production backup and a dry run. Web and the installed iPhone app read the table, so they show the four without a new build.
- Manual by design: after the migration reaches calis-prod, the leader opens `Bài mới` and sees the four names (M1). Not yet done.

## Decisions for you
- Merge into main, push (web deploy) and the iPhone build 4 with both changes: approved and done on 2026-12-31.
