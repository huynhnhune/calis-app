# FB-3 · Community: challenges
Dev: dev-2 · QE: qe-1 · Wave: 2 · Lane: [ui] · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: FB-1
## Goal
Replace `useMutation` with `useOnceMutation` at the sites below and prove each risky button sends one request on a double tap.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Double tap on Check-in hôm nay checks in once · new
- Double tap on Ghi logs once · new
- Double tap on Tham gia challenge joins once · new
- Double tap on Tạo challenge creates one challenge · new
## Escaped
Should have been caught by: a test that taps each write button twice in one step (none existed) · Check added here: the double-tap tests below, which fail on the code before the fix (red run required), and `scripts/check_mutation_guard.mjs` (FB-7) which stops a new `useMutation`.
## Contract (copied from design.md, D1, D2, D4, D5)
`apps/web/src/shared/useOnceMutation.ts` (merged by FB-1): `useOnceMutation(options)` is `useMutation` with a lock; `options.key?` is the slot, `options.value?` the choice within it (a call is dropped only if its slot is held and its choice equals the last accepted one); `byVariables` is exported; no `mutateAsync`.
Replacement rule for every site below (change nothing else): remove `useMutation` from the `@tanstack/react-query` import (keep the other names; delete the import line if nothing is left) and add `import { useOnceMutation } from '<relative path>/shared/useOnceMutation';` (and `byVariables` where a `value: byVariables` is listed); rename the call `useMutation(` to `useOnceMutation(`; where the list gives a slot, add `key: <it>,` and where it gives a choice add `value: <it>,` as the first properties of the options object (read D2 in design.md). Nobody here calls `mutateAsync`.
Sites (file:line, variable, lock):
- `features/community/ChallengeEditForm.tsx:23` `save` → default (one slot, every repeat dropped)
- `features/community/Challenges.tsx:91` `join` → default (one slot, every repeat dropped)
- `features/community/Challenges.tsx:97` `leave` → default (one slot, every repeat dropped)
- `features/community/Challenges.tsx:105` `log` → default (one slot, every repeat dropped)
- `features/community/Challenges.tsx:106` `after` → default (one slot, every repeat dropped)
- `features/community/Challenges.tsx:263` `create` → default (one slot, every repeat dropped)
- `features/community/ChallengeLeadControls.tsx:24` `remove` → default (one slot, every repeat dropped)
- `features/community/ChallengeLeadControls.tsx:28` `stop` → default (one slot, every repeat dropped)
D4: delete the `leaveOnce` ref in `Challenges.tsx` (the `useRef`, the `if (leaveOnce.current) return; leaveOnce.current = true;` lines) so the leave handler calls `leave.mutate()` with no per-call `onSettled`; in `ChallengeLeadControls.tsx` delete the `removing` and `stopping` refs the same way (`remove.mutate()` and `stop.mutate()`), and any `useRef` import left unused. The existing leave, delete and stop tests must pass unchanged.
## Files
Create: `apps/web/src/features/community/challenge-single-tap.test.tsx` · Edit: `apps/web/src/features/community/ChallengeEditForm.tsx`, `apps/web/src/features/community/ChallengeLeadControls.tsx`, `apps/web/src/features/community/Challenges.tsx` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/single-photo-post.test.tsx` for the test shape and the double tap; the existing test named in each hint below for the screen setup.
## Test setup
Double-tap recipe (copy it from `apps/web/src/features/community/single-photo-post.test.tsx`): make the API method slow (`vi.mocked(h.api.<method>).mockImplementation(() => new Promise<…>((r) => { finish = r; }))`), find the button with `screen.getByRole('button', { name })` AFTER the screen is ready, fire both clicks in ONE synchronous step, `act(() => { b.click(); b.click(); });`, expect the method called once, then resolve it inside `await act(async () => {})` and expect it still once. Never `userEvent.dblClick` and never two awaited `user.click`: React and react-query catch up between them and the test would pass on the broken code.
- `Check-in hôm nay` (`Challenges.tsx:164`, `api.logChallenge(id, 1)`): copy the joined-and-running consistency setup of `checkin-grid.test.tsx`; double click; expect `logChallenge` called once.
- `Ghi` (`Challenges.tsx:193`): copy the total/progress setup of `rep-entry-limit.test.tsx`, type `20` in the entry input, double click `Ghi`; expect `logChallenge` called once with `('core', 20)` (use the id of that test's fixture).
- `Tham gia challenge` (`Challenges.tsx:185`): copy from `challenge-polish.test.tsx` or `photos.test.tsx` (`Join with a before photo`); for a non-commit challenge no photo is needed; expect `joinChallenge` once.
- `Tạo challenge` (`Challenges.tsx:322`): copy the create-form setup of `challenge-polish.test.tsx` as the leader, fill the form so the button is enabled; expect `createChallenge` once.
- Existing tests to keep green: `challenge-polish.test.tsx`, `challenge-lead-controls.test.tsx`, `challenge-edit-form.test.tsx`, `challenge-cancelled.test.tsx`, `checkin-grid.test.tsx`, `rep-entry-limit.test.tsx`, `photos.test.tsx`.
Header line of each new test file: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Steps
1. Write the tests named as the scenarios; run them and SHOW THE RED RUN: every "Double tap" test must fail with the API method called 2 times (a test that passes on the unchanged code has clicks that are not synchronous enough: fix the test, not the code; the tests named "sends both" already hold and may be green). Commit: `test(FB-3): double tap sends one request`
2. Apply the replacement rule at every site; run the tests and the type check. Commit: `feat(FB-3): use useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/challenge-single-tap.test.tsx src/features/community/challenge-polish.test.tsx src/features/community/challenge-lead-controls.test.tsx src/features/community/challenge-edit-form.test.tsx src/features/community/challenge-cancelled.test.tsx src/features/community/checkin-grid.test.tsx src/features/community/rep-entry-limit.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Every scenario test above exists with its exact name and passes; the red commit comes first and showed the "Double tap" tests failing with two calls.
- [ ] `grep -n "useMutation" apps/web/src/features/community/ChallengeEditForm.tsx apps/web/src/features/community/ChallengeLeadControls.tsx apps/web/src/features/community/Challenges.tsx` finds no call and no import of `useMutation` (only `useOnceMutation`).
- [ ] The key and value of each site equal the list above (read each `useOnceMutation(` call).
- [ ] The existing tests of these screens still pass (the files named in the hints).
- [ ] `git diff --stat` lists only the files in Files.
- [ ] In trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`, Playwright `dblclick`) one double-click on two of the buttons above changes the data once (check the visible result: one comment, one check-in, one copy, as the screen shows it), and a single click still works.
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "A check, not a reminder". Test names equal scenario names. No business rule moves into the client.
