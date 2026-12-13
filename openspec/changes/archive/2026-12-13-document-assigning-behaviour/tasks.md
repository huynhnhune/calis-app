## 1. Giao bài scenarios point to their tests

- [x] 1.1 In `apps/web/src/features/assignments/assign.test.tsx`, list the new `workout-assignment` requirements in the `// spec:` header. Group or name the tests so each new scenario has one; nearly all exist already. Write a test first for any scenario that turns out to have none. Verify: `npm test -w @calis/web` passes.
- [x] 1.2 In `supabase/tests/workouts.test.ts`, move the delete test from `Requirement: Planning view` into a new `describe('Requirement: Deleting a workout')`. Add tests for "The editor says the target rests" and "Personal workout for a member who rests today" only if the web tests do not cover them. Verify: `npm test -w @calis/db` passes.

## 2. Notification scenarios

- [x] 2.1 In `supabase/tests/challenges-notifications.test.ts`, under `Requirement: Event notifications`, add tests for "New and replaced days together" (one `assigned` with `edited: false` for both days) and "Personal workout deleted" (nothing queued for Đông). Both describe the code as it is. Verify: `npm test -w @calis/db` passes. If either fails, stop and report: the code differs from the spec.

## 3. Documents

- [x] 3.1 Rewrite the Giao bài rule in `docs/ui-spec.md` §5 to keep only labels and layout: where the editor opens, the heading, the button names, the day card's select, `· đã có bài`, the dialog wording, and `Xóa bài` beside the heading. Link to `openspec/specs/workout-assignment/spec.md` for the behaviour. Verify: every label that `assign.test.tsx` checks is either still in the rule or covered by a requirement, and the rule is well under the current 507 words.
- [x] 3.2 Update `knowledge/product/overview.md` (`workout-assignment` row; the `notifications` row says deleting sends nothing). Add a `knowledge/log.md` entry for this change, including the decision that deleting a workout sends no notification, to keep notifications few. In `docs/lessons-learned.md`, mark the "Add an OpenSpec change with scenarios for the current Giao bài behaviour" item done. Verify: `npm run check:knowledge` passes.

## 4. Checks

- [x] 4.1 Run `npm run check`: knowledge, `openspec validate --all --strict`, typecheck and all tests. Verify: it exits 0.

## Workflow follow-up

- Archive the change once the user has reviewed it (`openspec archive document-assigning-behaviour`), then check that `openspec/specs/workout-assignment/spec.md` and `openspec/specs/notifications/spec.md` contain the new requirements.
