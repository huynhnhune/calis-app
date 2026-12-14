# FB-3 · Journeys and layout for the editor screen
Dev: dev-1 · QE: qe-2 · Wave: 2 · Lane: [e2e] · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: FB-1 (merged into `change/separate-assign-editor`)

## Goal
The browser journeys prove the editor is a screen of its own (plan hidden while it is open, shown again after assigning), and the 360px layout check measures the `← Giáo án` back control.

## Scenarios (test names, exact)
No new scenario owner: the scenarios are owned by FB-1. The journeys name the ones they exercise in their `// spec:` header (specs/workout-assignment/spec.md): `A plan cell opens the editor screen`; `Assigning goes back to the day`; `Deleting asks first`; `Another screen`; `A link from Lịch`; `An empty workout cannot be assigned`.

## Contract (copied from design.md, "E2E (FB-3)")
`journeys.spec.ts`
- Test "leader assigns from the weekly plan and can remove the assigned workout": after `open.click()` assert the `Kế hoạch` group (`plan`) has count 0; after assigning assert `plan` is visible again. The `// spec:` header line above it adds `A plan cell opens the editor screen; Assigning goes back to the day; Deleting asks first`.
- Test "a half-written workout waits while the leader looks at the library and the calendar" is renamed `a half-written workout waits while the leader looks at the calendar`: remove the Thư viện steps (the tabs are not reachable while the editor is open); assert `page.getByRole('tab', { name: 'Thư viện' })` has count 0 while the form is open; Lịch (bottom navigation, it does leave the editor; the draft is kept) → link `Giao bài · hôm nay` → the editor is shown again, not the day card: assert the `Soạn bài` form is visible, the note is kept and the `Bài trong ngày` region has count 0 (the old assertion on the `Hôm nay` heading is wrong now and must go); `Giao bài` → status, then the `Kế hoạch` group is visible. Its header line becomes `// spec: specs/workout-assignment/spec.md — Another screen; A link from Lịch; Assigning goes back to the day; An empty workout cannot be assigned`.
- Test "leader edits a member's own workout…": unchanged (saving returns to the day card it checks).
`layout.spec.ts`
- Header line becomes `// spec: specs/workout-assignment/spec.md — Exercise rows say what their numbers mean; The editor is a screen of its own`.
- Keep the existing `Giao bài, soạn bài` steps. Add one entry to the screens list: `['Giao bài, soạn bài từ giáo án', 'Phi Le', 'assign', [press('Thư viện'), async (p) => { await p.getByRole('button', { name: 'Mở thư viện giáo án' }).click(); }, async (p) => { await p.getByRole('button', { name: 'Giao bài này' }).first().click(); }]]`.

## Files
Edit: `apps/web/e2e/journeys.spec.ts`, `apps/web/e2e/layout.spec.ts` · Touch nothing else.

## Pattern to follow
The existing tests in those two files (same helpers, same `press(...)` steps).

## Steps
1. Make the edits in the Contract. FB-1 is already merged, so these tests pass at once; to prove they can fail, temporarily change the plan check `toHaveCount(0)` to `toHaveCount(1)`, run the journey, see it fail, then restore it. Then run `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` and see all green. Commit: `test(FB-3): journeys and layout for the editor screen`
2. There is no feat commit (the e2e files are the whole change); do not add one.
3. Look at the 360px screenshot of `Giao bài, soạn bài từ giáo án` (the layout spec saves or measures it) and note the back control is at least 44px tall.

## Commands
`export PATH=/usr/local/bin:$PATH` first. Parallel Playwright times out when the Mac is busy.
Test: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only the two e2e files changed; one `test(FB-3)` commit
- [ ] The renamed journey has no Thư viện step left and asserts the `Thư viện` tab count is 0 while the form is open
- [ ] The weekly-plan journey asserts the plan is hidden while the editor is open and visible after assigning
- [ ] `layout.spec.ts` has the new `Giao bài, soạn bài từ giáo án` entry and the new header line
- [ ] `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` passes; no `.skip`/`.only`; no weakened assertion
- [ ] qe-2 opened the editor screen at 320, 360, 768 and 1280px in light and dark, saw no horizontal overflow and the back control at least 44px tall

## Rules that apply
- `docs/ui-spec.md` §3 (44px tap targets, 8px between buttons).
- Run Playwright with `--workers=1` when the Mac is busy; start dev servers in the background and stop them by task, never `pkill -f vite`.
