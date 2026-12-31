# FB-5 · Calendar, workout card and park sessions
Dev: dev-1 · QE: qe-2 · Wave: 3 · Lane: [ui] · Tasks: 5.1, 5.2, 5.3, 5.4 · Depends on: FB-1
## Goal
Replace `useMutation` with `useOnceMutation` at the sites below and prove each risky button sends one request on a double tap.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Double tap on Hoàn thành buổi tự tập completes once · new
- Double tap on Check-in khi đến công viên checks in once · new
- Double tap on Check-in in Tập chung checks in once · new
- Double tap on Thêm buổi và báo cả nhóm adds one session · new
- Ticking two different exercises sends both · new
- Ticking, unticking and ticking again sends all three · already holds (the old code sends all three; it must stay green after the change)
- Answering Tham gia then Không sends both · new
## Escaped
Should have been caught by: a test that taps each write button twice in one step (none existed) · Check added here: the double-tap tests below, which fail on the code before the fix (red run required), and `scripts/check_mutation_guard.mjs` (FB-7) which stops a new `useMutation`.
## Contract (copied from design.md, D1, D2, D4, D5)
`apps/web/src/shared/useOnceMutation.ts` (merged by FB-1): `useOnceMutation(options)` is `useMutation` with a lock; `options.key?` is the slot, `options.value?` the choice within it (a call is dropped only if its slot is held and its choice equals the last accepted one); `byVariables` is exported; no `mutateAsync`.
Replacement rule for every site below (change nothing else): remove `useMutation` from the `@tanstack/react-query` import (keep the other names; delete the import line if nothing is left) and add `import { useOnceMutation } from '<relative path>/shared/useOnceMutation';` (and `byVariables` where a `value: byVariables` is listed); rename the call `useMutation(` to `useOnceMutation(`; where the list gives a slot, add `key: <it>,` and where it gives a choice add `value: <it>,` as the first properties of the options object (read D2 in design.md). Nobody here calls `mutateAsync`.
Sites (file:line, variable, lock):
- `features/calendar/WorkoutCard.tsx:26` `tick` → slot `key: ({ i }) => String(i)`, choice `value: ({ done }) => String(done)`
- `features/calendar/WorkoutCard.tsx:34` `skip` → slot `key: ({ i }) => String(i)`
- `features/calendar/WorkoutCard.tsx:38` `undo` → slot `key: (i) => String(i)`
- `features/calendar/WorkoutCard.tsx:39` `complete` → default (one slot, every repeat dropped)
- `features/calendar/CalendarScreen.tsx:31` `checkIn` → default (one slot, every repeat dropped)
- `features/calendar/CalendarScreen.tsx:47` `extra` → default (one slot, every repeat dropped)
- `features/calendar/CalendarScreen.tsx:56` `confirm` → choice `value: byVariables`
- `features/calendar/CalendarScreen.tsx:225` `poke` → slot `key: (id) => id`
- `features/park-sessions/SessionsScreen.tsx:62` `answer` → choice `value: byVariables`
- `features/park-sessions/SessionsScreen.tsx:119` `answer` → choice `value: byVariables`
- `features/park-sessions/SessionsScreen.tsx:122` `checkIn` → default (one slot, every repeat dropped)
- `features/park-sessions/SessionsScreen.tsx:123` `cancel` → default (one slot, every repeat dropped)
- `features/park-sessions/SessionsScreen.tsx:124` `restore` → default (one slot, every repeat dropped)
- `features/park-sessions/SessionsScreen.tsx:126` `addPhoto` → default (one slot, every repeat dropped)
- `features/park-sessions/SessionsScreen.tsx:198` `saveSchedule` → default (one slot, every repeat dropped)
- `features/park-sessions/SessionsScreen.tsx:202` `add` → default (one slot, every repeat dropped)

## Files
Create: `apps/web/src/features/calendar/calendar-single-tap.test.tsx`, `apps/web/src/features/park-sessions/sessions-single-tap.test.tsx` · Edit: `apps/web/src/features/calendar/CalendarScreen.tsx`, `apps/web/src/features/calendar/WorkoutCard.tsx`, `apps/web/src/features/park-sessions/SessionsScreen.tsx` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/single-photo-post.test.tsx` for the test shape and the double tap; the existing test named in each hint below for the screen setup.
## Test setup
Double-tap recipe (copy it from `apps/web/src/features/community/single-photo-post.test.tsx`): make the API method slow (`vi.mocked(h.api.<method>).mockImplementation(() => new Promise<…>((r) => { finish = r; }))`), find the button with `screen.getByRole('button', { name })` AFTER the screen is ready, fire both clicks in ONE synchronous step, `act(() => { b.click(); b.click(); });`, expect the method called once, then resolve it inside `await act(async () => {})` and expect it still once. Never `userEvent.dblClick` and never two awaited `user.click`: React and react-query catch up between them and the test would pass on the broken code.
- `Hoàn thành buổi tự tập` (`CalendarScreen.tsx:202`, API `completeExtraDay`) and `Check-in khi đến công viên` (`CalendarScreen.tsx:168`, API `checkIn`): copy the setups of `features/calendar/calendar.test.tsx` (it already presses `Hoàn thành buổi tự tập`).
- `Check-in` on a park session (`SessionsScreen.tsx:152`, API `checkIn`) and `Thêm buổi và báo cả nhóm` (`SessionsScreen.tsx` submit near line 238, API `addSession`, leader, form filled with a title and a date today or later): copy `features/park-sessions/sessions.test.tsx` and `schedule.test.tsx`.
- `Ticking two different exercises sends both`: render today's workout card with two unticked exercises, click the two checkboxes in one `act` (`.click()` on each); expect `tickExercise` called twice (already holds; read the real API name at `WorkoutCard.tsx:26`).
- `Ticking, unticking and ticking again sends all three`: one exercise, click its checkbox three times in one `act`; expect `tickExercise` called three times with `done` true, false, true (it is green before and after: it guards the rule that going back to an earlier choice is sent).
- `Answering Tham gia then Không sends both`: in the session's detail (`SessionsScreen.tsx:148-149`), click `Tham gia` then `Không` in one `act`; expect `answerSession` called twice with `true` and `false` (already holds).
- Existing tests to keep green: `calendar.test.tsx`, `sessions.test.tsx`, `schedule.test.tsx`.
Header line of each new test file: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Steps
1. Write the tests named as the scenarios; run them and SHOW THE RED RUN: every "Double tap" test must fail with the API method called 2 times (a test that passes on the unchanged code has clicks that are not synchronous enough: fix the test, not the code; the tests named "sends both" already hold and may be green). Commit: `test(FB-5): double tap sends one request`
2. Apply the replacement rule at every site; run the tests and the type check. Commit: `feat(FB-5): use useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/calendar/calendar-single-tap.test.tsx src/features/park-sessions/sessions-single-tap.test.tsx src/features/calendar/calendar.test.tsx src/features/park-sessions/sessions.test.tsx src/features/park-sessions/schedule.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Every scenario test above exists with its exact name and passes; the red commit comes first and showed the "Double tap" tests failing with two calls.
- [ ] `grep -n "useMutation" apps/web/src/features/calendar/CalendarScreen.tsx apps/web/src/features/calendar/WorkoutCard.tsx apps/web/src/features/park-sessions/SessionsScreen.tsx` finds no call and no import of `useMutation` (only `useOnceMutation`).
- [ ] The key and value of each site equal the list above (read each `useOnceMutation(` call).
- [ ] The existing tests of these screens still pass (the files named in the hints).
- [ ] `git diff --stat` lists only the files in Files.
- [ ] In trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`, Playwright `dblclick`) one double-click on two of the buttons above changes the data once (check the visible result: one comment, one check-in, one copy, as the screen shows it), and a single click still works.
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "A check, not a reminder". Test names equal scenario names. No business rule moves into the client.
