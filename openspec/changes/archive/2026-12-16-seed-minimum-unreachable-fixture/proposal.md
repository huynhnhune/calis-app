## Why

The scenario "Minimum no longer reachable" (`openspec/specs/challenges/spec.md`, Requirement: Commitment progress) says: 10 days remain, a participant has 12 of 23 days, and the system reports that the minimum can no longer be reached. The database test covers it (`supabase/tests/challenges-notifications.test.ts`), but the trial data has no commit challenge in that state, so the screen that shows it (the progress pill "Không thể đạt N%") cannot be seen or tested end to end with the scenario's own numbers. Approved by the stakeholder in chat on 2026-12-16 (option b).

## What Changes

- The trial seed (app and prototype) gains one commit challenge, "Thử thách 23 ngày": min rate 96%, from today − 13 to today + 9 (23 days). Đông is its only participant and has checked in on 12 days (today − 13 to today − 2). So 12 of 23 needed days are done, 10 days remain, and the minimum can no longer be reached.
- An end-to-end test named "Minimum no longer reachable" opens it as Đông and expects the pill "Không thể đạt 96%".
- The prototype's seed version goes from 11 to 12 so stored prototype states are rebuilt.

## Out of scope

- No business rule, SQL function, migration, RLS policy or UI component changes. No spec delta (`skip_specs: true`).
- No other seeded row changes: every existing challenge, member, entry, session, workout and feed story stays as it is.
- The difference between the ranking rate (`challenge_ranking`, counts today) and the progress rate (`commit_progress`, skips today if not checked in) is existing behaviour and is not touched.
