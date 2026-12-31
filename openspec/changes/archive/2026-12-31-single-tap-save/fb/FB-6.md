# FB-6 · Profile, members, onboarding and sign-out
Dev: dev-2 · QE: qe-2 · Wave: 3 · Lane: [ui] · Tasks: 6.1, 6.2, 6.3, 6.4 · Depends on: FB-1
## Goal
Replace `useMutation` with `useOnceMutation` at the sites below and prove each risky button sends one request on a double tap.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Double tap on Lên bậc advances once · new
- Double tap on Lưu, áp dụng từ saves the schedule once · new
- Double tap on Vào nhóm joins once · new
- Double tap on Tạo mã mời creates one code · new
## Escaped
Should have been caught by: a test that taps each write button twice in one step (none existed) · Check added here: the double-tap tests below, which fail on the code before the fix (red run required), and `scripts/check_mutation_guard.mjs` (FB-7) which stops a new `useMutation`.
## Contract (copied from design.md, D1, D2, D4, D5)
`apps/web/src/shared/useOnceMutation.ts` (merged by FB-1): `useOnceMutation(options)` is `useMutation` with a lock; `options.key?` is the slot, `options.value?` the choice within it (a call is dropped only if its slot is held and its choice equals the last accepted one); `byVariables` is exported; no `mutateAsync`.
Replacement rule for every site below (change nothing else): remove `useMutation` from the `@tanstack/react-query` import (keep the other names; delete the import line if nothing is left) and add `import { useOnceMutation } from '<relative path>/shared/useOnceMutation';` (and `byVariables` where a `value: byVariables` is listed); rename the call `useMutation(` to `useOnceMutation(`; where the list gives a slot, add `key: <it>,` and where it gives a choice add `value: <it>,` as the first properties of the options object (read D2 in design.md). Nobody here calls `mutateAsync`.
Sites (file:line, variable, lock):
- `features/assignments/MembersPanel.tsx:25` `defaults` → slot `key: ({ level }) => level`, choice `value: ({ days }) => JSON.stringify(days)`
- `features/assignments/MembersPanel.tsx:94` `level` → choice `value: byVariables`
- `features/assignments/MembersPanel.tsx:98` `schedule` → choice `value: byVariables`
- `features/assignments/MembersPanel.tsx:144` `level` → choice `value: byVariables`
- `features/assignments/MembersPanel.tsx:149` `vice` → choice `value: byVariables`
- `features/assignments/MembersPanel.tsx:207` `invite` → default (one slot, every repeat dropped)
- `features/profile/NotificationSettings.tsx:23` `enable` → default (one slot, every repeat dropped)
- `features/profile/NotificationSettings.tsx:37` `disable` → default (one slot, every repeat dropped)
- `features/profile/ProfileScreen.tsx:59` `advance` → slot `key: (skill) => skill`
- `features/profile/ProfileScreen.tsx:76` `avatarUpload` → default (one slot, every repeat dropped)
- `features/profile/ProfileScreen.tsx:80` `privacy` → choice `value: byVariables`
- `features/profile/ProfileScreen.tsx:111` `goal` → choice `value: byVariables`
- `features/profile/ProfileScreen.tsx:340` `save` → default (one slot, every repeat dropped)
- `features/profile/ProfileScreen.tsx:368` `save` → default (one slot, every repeat dropped)
- `features/profile/ProfileScreen.tsx:369` `reset` → default (one slot, every repeat dropped)
- `features/onboarding/JoinGroup.tsx:14` `join` → default (one slot, every repeat dropped)
- `features/onboarding/SignIn.tsx:11` `start` → default (one slot, every repeat dropped)
- `shared/useSignOut.ts:9` (returned mutation) → default (one slot, every repeat dropped)

## Files
Create: `apps/web/src/features/profile/profile-single-tap.test.tsx`, `apps/web/src/features/onboarding/onboarding-single-tap.test.tsx`, `apps/web/src/features/assignments/members-single-tap.test.tsx` · Edit: `apps/web/src/features/assignments/MembersPanel.tsx`, `apps/web/src/features/onboarding/JoinGroup.tsx`, `apps/web/src/features/onboarding/SignIn.tsx`, `apps/web/src/features/profile/NotificationSettings.tsx`, `apps/web/src/features/profile/ProfileScreen.tsx`, `apps/web/src/shared/useSignOut.ts` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/single-photo-post.test.tsx` for the test shape and the double tap; the existing test named in each hint below for the screen setup.
## Test setup
Double-tap recipe (copy it from `apps/web/src/features/community/single-photo-post.test.tsx`): make the API method slow (`vi.mocked(h.api.<method>).mockImplementation(() => new Promise<…>((r) => { finish = r; }))`), find the button with `screen.getByRole('button', { name })` AFTER the screen is ready, fire both clicks in ONE synchronous step, `act(() => { b.click(); b.click(); });`, expect the method called once, then resolve it inside `await act(async () => {})` and expect it still once. Never `userEvent.dblClick` and never two awaited `user.click`: React and react-query catch up between them and the test would pass on the broken code.
- `Lên bậc` (`ProfileScreen.tsx:197`, aria-label `Lên bậc <skill name>`, API `advanceSkill`): copy a skills setup from `features/profile/profile.test.tsx` where a skill is owned; if none shows the button, build the fixture the way `ProfileScreen.tsx:190-197` needs (read the condition `!owned`).
- `Lưu, áp dụng từ …` (`ProfileScreen.tsx:384`, API `setMyTrainingDays`): copy `profile.test.tsx` (it already presses it); change the chosen days first so the button is enabled; match the name with a regular expression `/^Lưu, áp dụng từ/`.
- `Vào nhóm` (`JoinGroup.tsx:22`, API `joinGroup`): copy `features/onboarding/onboarding.test.tsx`; fill code and name first.
- `Tạo mã mời` (`MembersPanel.tsx:224`, API `createInvite`): copy the setup of `features/assignments/assign.test.tsx` or `members.test.tsx` that already presses it.
- Existing tests to keep green: `profile.test.tsx`, `notifications.test.tsx`, `onboarding.test.tsx`, `members.test.tsx`, `assign.test.tsx`, `shared/signOut.test.tsx`, `app/app.test.tsx`, `app/ios.test.tsx`.
- `useSignOut.ts` returns the hook's result: its callers use `mutate` and `isPending` only, so the new type has no `mutateAsync`; keep its return type inferred.
Header line of each new test file: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Steps
1. Write the tests named as the scenarios; run them and SHOW THE RED RUN: every "Double tap" test must fail with the API method called 2 times (a test that passes on the unchanged code has clicks that are not synchronous enough: fix the test, not the code; the tests named "sends both" already hold and may be green). Commit: `test(FB-6): double tap sends one request`
2. Apply the replacement rule at every site; run the tests and the type check. Commit: `feat(FB-6): use useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/profile/profile-single-tap.test.tsx src/features/onboarding/onboarding-single-tap.test.tsx src/features/assignments/members-single-tap.test.tsx src/features/profile/profile.test.tsx src/features/profile/notifications.test.tsx src/features/onboarding/onboarding.test.tsx src/features/assignments/members.test.tsx src/shared/signOut.test.tsx src/app/app.test.tsx src/app/ios.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Every scenario test above exists with its exact name and passes; the red commit comes first and showed the "Double tap" tests failing with two calls.
- [ ] `grep -n "useMutation" apps/web/src/features/assignments/MembersPanel.tsx apps/web/src/features/onboarding/JoinGroup.tsx apps/web/src/features/onboarding/SignIn.tsx apps/web/src/features/profile/NotificationSettings.tsx apps/web/src/features/profile/ProfileScreen.tsx` finds no call and no import of `useMutation` (only `useOnceMutation`).
- [ ] The key and value of each site equal the list above (read each `useOnceMutation(` call).
- [ ] The existing tests of these screens still pass (the files named in the hints).
- [ ] `git diff --stat` lists only the files in Files.
- [ ] In trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`, Playwright `dblclick`) one double-click on two of the buttons above changes the data once (check the visible result: one comment, one check-in, one copy, as the screen shows it), and a single click still works.
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "A check, not a reminder". Test names equal scenario names. No business rule moves into the client.
