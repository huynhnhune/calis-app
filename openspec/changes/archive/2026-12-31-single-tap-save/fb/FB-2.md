# FB-2 · Community: comments, reactions, photos
Dev: dev-1 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: FB-1
## Goal
Replace `useMutation` with `useOnceMutation` at the sites below and prove each risky button sends one request on a double tap.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Double tap on Gửi posts one comment · new
- Reactions on two different posts are both sent · new
## Escaped
Should have been caught by: a test that taps each write button twice in one step (none existed) · Check added here: the double-tap tests below, which fail on the code before the fix (red run required), and `scripts/check_mutation_guard.mjs` (FB-7) which stops a new `useMutation`.
## Contract (copied from design.md, D1, D2, D4, D5)
`apps/web/src/shared/useOnceMutation.ts` (merged by FB-1): `useOnceMutation(options)` is `useMutation` with a lock; `options.key?` is the slot, `options.value?` the choice within it (a call is dropped only if its slot is held and its choice equals the last accepted one); `byVariables` is exported; no `mutateAsync`.
Replacement rule for every site below (change nothing else): remove `useMutation` from the `@tanstack/react-query` import (keep the other names; delete the import line if nothing is left) and add `import { useOnceMutation } from '<relative path>/shared/useOnceMutation';` (and `byVariables` where a `value: byVariables` is listed); rename the call `useMutation(` to `useOnceMutation(`; where the list gives a slot, add `key: <it>,` and where it gives a choice add `value: <it>,` as the first properties of the options object (read D2 in design.md). Nobody here calls `mutateAsync`.
Sites (file:line, variable, lock):
- `features/community/GroupScreen.tsx:49` `upload` → default (one slot, every repeat dropped)
- `features/community/GroupScreen.tsx:98` `react` → slot `key: ({ id, emoji }) => `${id}:${emoji}``
- `features/community/GroupScreen.tsx:144` `add` → slot `key: (text) => text`
- `features/community/GroupScreen.tsx:179` `post` → default (one slot, every repeat dropped)
- `shared/PhotoParts.tsx:38` `remove` → default (one slot, every repeat dropped)
D4: in `GroupScreen.tsx` delete the `posting` ref in `PhotoPost` (the `useRef`, the `posting.current = null` in `onError`, and the `if (posting.current === file) return; posting.current = file;` in the button's `onClick`, leaving `onClick={() => post.mutate(file)}`), and the unused `useRef` import if nothing else uses it. `single-photo-post.test.tsx` must pass unchanged.
## Files
Create: `apps/web/src/features/community/group-single-tap.test.tsx` · Edit: `apps/web/src/features/community/GroupScreen.tsx`, `apps/web/src/shared/PhotoParts.tsx` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/single-photo-post.test.tsx` for the test shape and the double tap; the existing test named in each hint below for the screen setup.
## Test setup
Double-tap recipe (copy it from `apps/web/src/features/community/single-photo-post.test.tsx`): make the API method slow (`vi.mocked(h.api.<method>).mockImplementation(() => new Promise<…>((r) => { finish = r; }))`), find the button with `screen.getByRole('button', { name })` AFTER the screen is ready, fire both clicks in ONE synchronous step, `act(() => { b.click(); b.click(); });`, expect the method called once, then resolve it inside `await act(async () => {})` and expect it still once. Never `userEvent.dblClick` and never two awaited `user.click`: React and react-query catch up between them and the test would pass on the broken code.
- Feed and comments: copy the setup of `features/community/group.test.tsx` (the test that renders feed events with `Viết bình luận…`). `Gửi` is the submit button of the comment form (`GroupScreen.tsx` near line 154); the API method is `addComment` (read `api.` in the site). Type a comment with `userEvent`, then the synchronous double click.
- Reactions: render two feed events; click the reaction button of event 1 and of event 2 in one `act` (two different buttons, each `.click()`); expect `toggleReaction` called twice (already holds).
- Existing tests to keep green: `group.test.tsx`, `photos.test.tsx`, `single-photo-post.test.tsx`, `photo-download.test.tsx`.
Header line of each new test file: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Steps
1. Write the tests named as the scenarios; run them and SHOW THE RED RUN: every "Double tap" test must fail with the API method called 2 times (a test that passes on the unchanged code has clicks that are not synchronous enough: fix the test, not the code; the tests named "sends both" already hold and may be green). Commit: `test(FB-2): double tap sends one request`
2. Apply the replacement rule at every site; run the tests and the type check. Commit: `feat(FB-2): use useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/group-single-tap.test.tsx src/features/community/group.test.tsx src/features/community/photos.test.tsx src/features/community/single-photo-post.test.tsx src/features/community/photo-download.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Every scenario test above exists with its exact name and passes; the red commit comes first and showed the "Double tap" tests failing with two calls.
- [ ] `grep -n "useMutation" apps/web/src/features/community/GroupScreen.tsx apps/web/src/shared/PhotoParts.tsx` finds no call and no import of `useMutation` (only `useOnceMutation`).
- [ ] The key and value of each site equal the list above (read each `useOnceMutation(` call).
- [ ] The existing tests of these screens still pass (the files named in the hints).
- [ ] `git diff --stat` lists only the files in Files.
- [ ] In trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`, Playwright `dblclick`) one double-click on two of the buttons above changes the data once (check the visible result: one comment, one check-in, one copy, as the screen shows it), and a single click still works.
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "A check, not a reminder". Test names equal scenario names. No business rule moves into the client.
