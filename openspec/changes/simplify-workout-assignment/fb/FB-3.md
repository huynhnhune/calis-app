# FB-3 · Journeys and layout for the empty start
Dev: dev-1 · QE: qe-2 · Wave: 3 · Lane: [e2e] · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: FB-2 (merged into `change/simplify-workout-assignment`; branch from it after the merge)

## Goal
Update the Playwright journeys and the narrow-phone layout check so they pass with the editor that starts empty and shows row units and move buttons.

## Scenarios (test names, exact)
- A level's new workout starts empty (specs/workout-assignment/spec.md) — journey "leader assigns from the weekly plan and can remove the assigned workout"
- Copying says where it came from (specs/workout-assignment/spec.md) — the same journey copies the first `Bài đã giao gần đây` option
- An empty workout cannot be assigned (specs/workout-assignment/spec.md) — the same journey asserts the disabled button
- Exercise rows say what their numbers mean / The ends of the list (specs/workout-assignment/spec.md) — layout test "Narrow phone: Giao bài, soạn bài" now covers several rows with units and move buttons

Test names stay as they are in the files; add a `// spec:` comment above each changed test naming the scenarios.

## Contract (copied from design.md)
- Journey "leader assigns from the weekly plan and can remove the assigned workout" (`journeys.spec.ts`, near line 34): after tapping a `+` cell, assert there is no `Đang dùng` line and `Giao bài` is disabled; then copy the first option of the `Bài đã giao gần đây` group in the copy select (`Chép từ giáo án hoặc bài đã giao`), assert a line starting `Đang dùng bài của `, then assign. It used to assert `^Đang dùng bài đã giao ` and assign at once.
- Journey "a half-written workout waits while the leader looks at the library and the calendar" (near line 57): it only typed a note and then assigned; now pick an exercise in `Bài tập 1` before assigning.
- `layout.spec.ts` "Narrow phone: Giao bài, soạn bài": add a step that copies the first lesson so the check covers several rows with unit words and `↑` `↓` at 360px; the existing no-overflow assertion must hold.
- UI facts the tests may rely on: field label `Bài tập`; row selects `Bài tập n`; inputs `Số hiệp` / `Số vòng` / `Số rep` / `Số giây`; move buttons `Chuyển dòng n lên` / `Chuyển dòng n xuống`; button `Giao bài`; reason `Chọn ít nhất một bài.`; copy select aria-label `Giáo án hoặc bài đã giao`.

## Files
Create: none · Edit: `apps/web/e2e/journeys.spec.ts`, `apps/web/e2e/layout.spec.ts` · Touch nothing else (not `helpers.ts`; if a helper is needed, write it inside the spec file).

## Pattern to follow
The existing tests in those two files: same `page` set-up, same locators, same helpers imported from `./helpers`.

## Steps
1. Edit the three tests to the new flow; run them against the unmerged-editor-free branch (the editor is already merged) and see the old assertions fail before you change them (run first, note the failing assertion line). Commit: `test(FB-3): e2e journeys for the empty start`
2. Fix any locator problems until both files are green. If step 1 already produced green tests, commit only the test commit and say so. Commit (if needed): `feat(FB-3): e2e journeys for the empty start`

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` · Type check: `npm run typecheck -w @calis/web`

## Acceptance (QE checks each line)
- [ ] Only the two spec files changed
- [ ] The first journey asserts: no `Đang dùng` line and a disabled `Giao bài` after the `+` tap; a `Đang dùng bài của …` line after the copy; the workout is assigned and can still be removed
- [ ] The second journey picks an exercise before assigning and still checks the half-written workout survives the library and calendar
- [ ] The layout test copies a lesson and still asserts no horizontal overflow at 360px
- [ ] No `.skip`/`.only`, no `waitForTimeout` added, no weakened assertion
- [ ] Both spec files pass with `--workers=1`; the other journeys in the file were not touched
- [ ] Type check passes

## Rules that apply
- CLAUDE.md quirks: run Playwright with `--workers=1`; stop any dev server you started by its task, never `pkill -f vite`.
- A timeout while the Mac is busy is not a verdict; rerun the file alone.
