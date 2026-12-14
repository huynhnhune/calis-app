# FB-4 · Prototype follows the editor screen
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 4.1, 4.2, 4.3, 4.4 · Depends on: none (its visual parity step needs FB-1 merged; see Steps)

## Goal
`prototype/index.html` shows the editor as a screen of its own with a back control, without `Hủy` and without `↑` `↓`, as the app does after FB-1.

## Scenarios (test names, exact)
None owned. The behaviour is the one in specs/workout-assignment/spec.md (`The editor is a screen of its own`, `Assigning goes back to Giao bài`, `Going back from the editor`, `Each workout of the day opens for editing`), whose tests live in FB-1. The prototype has no unit tests; the check is by hand and by `visual:compare`.

## Contract (copied from design.md, "FB-4 details")
- `vAssign`: when `ui.draft.open`, return only the editor screen: a back button (`data-act="dback"`, text `← Giao bài` / `← Giáo án` / `← {name}` from a new `ui.draft.back` = `'give' | 'lessons' | <member id>`), a `sec-h` with `<h2>` `Bài mới` / `Sửa bài` and the delete controls, then the form card. Do not render `head`, `planGrid` or `dayCard` while the draft is open.
- `plancell`, `dedit`, `dr-give` set `back: 'give'`; `lgive` sets `back: 'lessons'`; `memassign` sets `back: <member id>`.
- `dback` (replaces `dclose`): when the draft has unsaved changes, asks with the existing pending dialog; on leaving, `closeDraft()` then go to the target (`'give'` → stay on `#assign` with `asub = 'give'`; `'lessons'` → `location.hash = '#lessons'`; a member id → `ui.asub = 'team'; ui.viewMember = id`).
- `pdok` for a close: the same leaving path as `dback`.
- Assign, save and `delok`: close and show Giao bài (`ui.asub = 'give'`, `ui.viewMember = null`, `location.hash = '#assign'`) on the workout's first day when it is in the next 7 days.
- Opening a workout keeps `ui.draft.date` (the day looked at) as it is; only assigning, saving and deleting move it.
- Remove the `Hủy` button (`data-act="dclose"`), the `↑` `↓` buttons and their handlers (`uprow`, `downrow`). Keep the units beside the numbers.
- No sample-data change: the seed `ver` stays 11.
- The back button is a `btn` styled like the prototype's other back controls (search the file for `← Lịch` or `← Giao bài`); no new colour or spacing token.

## Files
Edit: `prototype/index.html` · Generated, committed: `demo/index.html` (by `python3 scripts/build_demo.py`) · Touch nothing else. The Chakra build output (`prototype/chakra/dist`) is git-ignored; rebuild it but do not commit it.

## Pattern to follow
The prototype's `vAssign`, `vMember`, `lgive`, `memassign` and `dclose` handlers: grep `data-act="dclose"`, `case 'dclose'`, `case 'uprow'`, `case 'lgive'`, `case 'memassign'`, `case 'pdok'`, `case 'delok'`, `case 'plancell'`, `case 'dedit'`.

## Test rule
A prototype has no unit tests, so there is no red run. Two commits: `feat(FB-4): prototype shows the editor on its own screen` (the edit of `prototype/index.html`), then `chore(FB-4): rebuild demo` (the regenerated `demo/index.html`). Hand check before the first commit (open `prototype/index.html` or the rebuilt demo in a browser at 360px): tap a `+` cell → editor replaces the plan, heading `Bài mới`, `← Giao bài`, no `Hủy`, no `↑` `↓`; `← Giao bài` returns with no question when nothing changed and asks `Bỏ …?` when something did; `Giao bài này` from Thư viện → `← Giáo án`; `Giao bài riêng` on a member → `← {name}`; assigning, saving and deleting end on Giao bài.

## Steps
1. Edit `prototype/index.html` per the Contract; hand check. Commit: `feat(FB-4): prototype shows the editor on its own screen`
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Restart a :5183 preview if one was started by hand (it does not pick up new hashed assets). Commit the regenerated `demo/index.html`: `chore(FB-4): rebuild demo`
3. Parity: the app must have FB-1 for a fair comparison. Run `npm run visual:compare -w @calis/web -- --workers=1` only on a tree that contains FB-1 (the TL runs this step after merging FB-1 and merging FB-4); the dev records in the hand-over note that the step is pending. The `assign-form` view (a `✓` cell) now shows the editor screen in both app and prototype; the remaining 1–12% pixel differences are seed data.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Build: `python3 scripts/build_demo.py` · `npm run build -w @calis/chakra-prototype` · Parity (after FB-1 is merged): `npm run visual:compare -w @calis/web -- --workers=1` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `prototype/index.html` and `demo/index.html` changed; the feat commit comes before the chore commit
- [ ] `grep -n "dclose\|uprow\|downrow\|Chuyển dòng" prototype/index.html` finds nothing
- [ ] Opening a workout from a plan cell, `Sửa`, the day select, a lesson and a member shows the editor alone: no plan, day card or `head`
- [ ] The back button reads `← Giao bài`, `← Giáo án` or `← {name}` by where it was opened and returns there; it asks first only with unsaved changes
- [ ] Assigning, saving and deleting end on Giao bài on the right day; the seed `ver` is still 11
- [ ] `demo/index.html` and the Chakra build are rebuilt from this `prototype/index.html`
- [ ] Parity run recorded (by the TL after FB-1): no new difference beyond seed data; screenshots opened at 360px light and dark
- [ ] qe-2 looked at the prototype editor at 320, 360, 768 and 1280px, screenshots opened

## Rules that apply
- CLAUDE.md › Prototype: same change as the app, bump `ver` only when sample data changes (it does not), rebuild demo and Chakra, restart a hand-started :5183 preview, run parity. Compare against the Chakra build or `demo/index.html`, never the raw prototype.
- `docs/ui-spec.md` §3: tappable at least 44px tall. Spec and database rules win over prototype looks.
- Start servers in the background and stop them by task; never `pkill -f vite`.
