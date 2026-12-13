## 1. `Sửa` on each workout of the day (app)

- [x] 1.1 Tests first, in `apps/web/src/features/assignments/assign.test.tsx`. Turn "the day card only shows what is assigned: a workout is edited or deleted from its ✓ cell" into "each workout of the day has `Sửa` and no delete". The test checks both of today's workouts have `Sửa bài của …`, nothing matches `/^Xóa bài của/` on the day card, and no editor is open. Add one test for each remaining scenario of "Each workout of the day can be edited": a level's workout (heading `Sửa bài`, its note), a personal workout saved for the same member and day, assigned by mistake (`Sửa`, `Xóa bài`, `Xác nhận xóa`, then `deleteAssignment` is called with that workout), another workout being written (`Bỏ bài đang soạn?`, and `Tiếp tục soạn` keeps it), and the workout already open (no dialog, changes kept). Add the requirement to the `// spec:` header and to "The editor opens only for a chosen workout". Verify: the new tests fail before 1.2.
- [x] 1.2 In `apps/web/src/features/assignments/AssignScreen.tsx`, give each `.asg-item` row a `btn sm` `Sửa` at the right end of its name line, labelled `Sửa bài của <target>`, calling `request(draftFor(assignmentTarget(a), a.day, { editing: a }))`. It is shown whether or not the editor is open. The `x/y xong` pill moves onto the name line, just before `Sửa` (see design.md, "Where it sits"). Add the styles to `apps/web/src/shared/styles/app.css`: the name and tags wrap, the pill and `Sửa` keep their width, and `Sửa` is 44px tall. Verify: `npm test -w @calis/web` passes.
- [x] 1.3 In `apps/web/e2e/journeys.spec.ts`, "leader edits a member's own workout…" opens Đông's workout with `Sửa bài của Đông` on the day card instead of the select. Verify: `npm run e2e -w @calis/web -- --workers=1 journeys layout` passes, including `Narrow phone: Giao bài, kế hoạch`.

## 2. Prototype

- [x] 2.1 In `prototype/index.html`, add the same `Sửa` to each `asg-item` row of the day card. It opens the workout as the ✓ cell does, with the same question about unsaved work. Reuse or replace the old `.asg-item>.btn{margin-left:auto}` so `Sửa` sits on the name line. Verify: run `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype`, restart a manually started :5183 preview, then run `npm run visual:compare -w @calis/web -- --workers=1`. The `assign` screens differ only where they did before this change.

## 3. Documents

- [x] 3.1 In `docs/ui-spec.md` §5 (Giao bài), add `Sửa` on a workout of the day to the ways in. In the day card bullet, replace "with no `Sửa` or `Xóa`" with: each workout has `Sửa` at the right end of its name line, and no `Xóa` (deleting is `Xóa bài` in the editor). Reword "nothing on the card appears or disappears with what is assigned" so it covers the card's own controls. Verify: every label that `assign.test.tsx` checks for the day card is in the rule.
- [x] 3.2 Update the `workout-assignment` row of `knowledge/product/overview.md`: one editor opens from a plan cell, a workout's `Sửa`, the day card's select, a lesson or a member. Add a `knowledge/log.md` entry for 2026-12-13: `Sửa` is back on each workout of the day, `Xóa` stays in the editor, it reverses part of 2026-12-10, and the prototype does the same. Verify: `npm run check:knowledge` passes.

## 4. Checks

- [x] 4.1 Run `npm run check`: knowledge, `openspec validate --all --strict`, typecheck and all tests. Verify: it exits 0.

## Workflow follow-up

- Archive `document-assigning-behaviour` first. It adds "The editor opens only for a chosen workout", which this change modifies, and `openspec archive add-edit-on-day-workouts` refuses until that requirement is in `openspec/specs/workout-assignment/spec.md`.
- Then archive this change and check that the main spec has "Each workout of the day can be edited" and the updated list of ways into the editor.
