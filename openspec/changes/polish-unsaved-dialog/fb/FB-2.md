# FB-2 · Prototype: unsaved-changes dialog follows the app look
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 2.1, 2.2 · Depends on: none (it copies the target layout in design.md, not FB-1's code)

## Goal
The prototype's pending dialog (`Bỏ thay đổi?`, `Bỏ bài đang soạn?`, `Chép đè bài đang soạn?`) has the same card look as the app after FB-1, and its two buttons fit inside it at 320px and 360px.

## Scenarios (test names, exact)
None. The prototype has no unit tests; the check is by hand.

## Contract (copied from design.md, "Target layout")
- Markup and `data-act` values stay: `.modal-bg > .card.modal[role=dialog] > h3, p, .row > button[data-act=pdno], button[data-act=pdok]` in `vEditor` (around line 1725–1728). Words, order and handlers do not change.
- Card: width never wider than the viewport minus `var(--sp-4)` each side, max 380px (the `.modal` rule near line 621); `--surface`, 1px `--line`, `--r-card`, padding and gap by tokens (`.card` already gives these; keep them).
- Title (`h3`) at `--fs-h2`, text at `--fs-body`, via the prototype's type tokens (no px/rem literals, no inline style).
- Buttons row: wraps (`flex-wrap: wrap`), gap `var(--sp-2)`, each button `min-height: 44px` and `min-width: 0`; a label that does not fit beside the other takes its own full-width line. Nothing cut at 320px.
- No seed change: the seed `ver` stays as it is. No new colour or token.

## Files
Edit: `prototype/index.html` · Generated, committed: `demo/index.html` (by `python3 scripts/build_demo.py`) · Touch nothing else. The Chakra build output (`prototype/chakra/dist`) is git-ignored; rebuild it but do not commit it.

## Pattern to follow
The prototype's `.modal-bg`, `.modal`, `.card`, `.row`, `.grow` and `.confirm-btns` rules (grep them); other prototype `.btn` rules for the 44px height.

## Test rule
No unit tests, so no red run. Two commits: `feat(FB-2): prototype dialog follows the app look` (the edit of `prototype/index.html`), then `chore(FB-2): rebuild demo` (the regenerated `demo/index.html`). Parity is informational.

## Steps
1. Edit `prototype/index.html` per the Contract. Check by hand in a browser at 320, 360 and 768px, light and dark: open a workout in Giao bài as the leader, change a number, tap the back button → `Bỏ thay đổi?`; also a new workout with a day added → `Bỏ bài đang soạn?`; a copy over changed rows → `Chép đè bài đang soạn?`. Commit: `feat(FB-2): prototype dialog follows the app look`
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Restart a :5183 preview if one was started by hand. Commit the regenerated `demo/index.html`: `chore(FB-2): rebuild demo`
3. Informational: `npm run visual:compare -w @calis/web -- --workers=1` on a tree that has FB-1 (the TL runs it after both merges); the dev notes in the hand-over that it is pending. Any difference beyond seed data is reported, not blocking.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Build: `python3 scripts/build_demo.py` · `npm run build -w @calis/chakra-prototype` · Parity (informational): `npm run visual:compare -w @calis/web -- --workers=1` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `prototype/index.html` and `demo/index.html` changed; the feat commit comes before the chore commit
- [ ] The words, the button order and the `data-act` handlers of the dialog are unchanged (`grep -n 'pdno\|pdok' prototype/index.html` shows the same two buttons)
- [ ] `Bỏ thay đổi?` at 320px and 360px, light and dark: both buttons fully inside the card, none cut
- [ ] The card is never wider than the screen, no horizontal scroll, at 320, 360 and 768px; buttons at least 44px tall; no px/rem font-size literal added
- [ ] Title and text sizes and the card's border and radius match the app dialog (compare with FB-1's screenshots)
- [ ] `demo/index.html` and the Chakra build are rebuilt from this `prototype/index.html`
- [ ] Screenshots opened by the QE at 320, 360, 768px, light and dark

## Rules that apply
- CLAUDE.md › Prototype: same change as the app, rebuild demo and Chakra, restart a hand-started :5183 preview, run parity (informational here). Compare against the Chakra build or `demo/index.html`, never the raw prototype.
- docs/ui-spec.md §1 (tokens only for font size) and §3 (44px).
- Start servers in the background and stop them by task; never `pkill -f vite`.
