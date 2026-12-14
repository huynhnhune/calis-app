# FB-2 · Prototype: confirm dialog in the same style
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 2.1, 2.2 · Depends on: none (it copies the target look in design.md, not FB-1's code)

## Goal
The prototype's pending dialog (`Bỏ thay đổi?`, `Bỏ bài đang soạn?`, `Chép đè bài đang soạn?`) has the same style as the app after FB-1: app heading, muted text, two equal 48px buttons, a danger-bordered confirm and a clearer dim.

## Scenarios (test names, exact)
None. The prototype has no unit tests; the check is by hand.

## Contract (copied from design.md, "Target look")
- Markup in `vEditor` (around line 1725–1728) keeps its words, order, `role="dialog"` and `data-act="pdno"` / `"pdok"`. Class changes allowed: the buttons become `class="btn"` (cancel, left) and `class="btn danger"` (confirm, right), and the row `<div class="row">` becomes `<div class="confirm-btns">`.
- CSS (near the `.modal` rules, lines 620–625): replace the `.modal .row` rules by `.modal .confirm-btns{grid-template-columns:1fr 1fr;gap:var(--sp-2)}` and `.modal .confirm-btns .btn{min-height:48px;min-width:0;padding:8px 14px;white-space:normal}` (the global `.confirm-btns` is `auto-fit` and has `padding-block:11px`, so the dialog sets its own); `.modal .btn.danger{border-color:var(--danger)}`.
- `.modal p{color:var(--muted)}` (keep `--fs-body` / `--lh-body`); if not readable in light or dark, keep `--fg` and say so in the hand-over.
- `.modal h3`: keep the heading style the prototype already has for `h3` (display font, 800, `--fs-h2`, no uppercase, line 585–587); drop the earlier `.modal h3` override only if it repeats it.
- `.modal-bg` background `rgba(0,0,0,.6)` (was `.45`).
- No new colour, token or `px`/`rem` font size. No seed change (the seed `ver` stays as it is).

## Files
Edit: `prototype/index.html` · Generated, committed: `demo/index.html` (by `python3 scripts/build_demo.py`) · Touch nothing else. The Chakra build output (`prototype/chakra/dist`) is git-ignored; rebuild it but do not commit it.

## Pattern to follow
The prototype's `.btn`, `.btn.danger`, `.confirm-btns` rules (lines 91–100, 431–446, 598) and the `.modal` rules from the last change (lines 620–625).

## Test rule
No unit tests, so no red run. Two commits: `feat(FB-2): prototype dialog follows the app's style`, then `chore(FB-2): rebuild demo` (the regenerated `demo/index.html`). Parity is informational.

## Steps
1. Edit `prototype/index.html` per the Contract. Open it (or the rebuilt demo) in a browser and look at the three dialogs at 320, 360 and 768px, light and dark: open a workout in Giao bài as the leader, change a number, tap the back button → `Bỏ thay đổi?`; a new workout with a day added → `Bỏ bài đang soạn?`; a copy over changed rows → `Chép đè bài đang soạn?`. Open every screenshot. Commit: `feat(FB-2): prototype dialog follows the app's style`
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Restart a :5183 preview if one was started by hand. Commit `demo/index.html`: `chore(FB-2): rebuild demo`
3. Informational: `npm run visual:compare -w @calis/web -- --workers=1` on a tree that has FB-1 (the TL runs it after both merges); note it as pending in the hand-over.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Build: `python3 scripts/build_demo.py` · `npm run build -w @calis/chakra-prototype` · Parity (informational): `npm run visual:compare -w @calis/web -- --workers=1` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `prototype/index.html` and `demo/index.html` changed; the feat commit comes before the chore commit
- [ ] Words, button order and the `pdno` / `pdok` handlers are unchanged
- [ ] Two buttons of equal width, each at least 48px tall, side by side at 320, 360 and 768px, light and dark; none cut
- [ ] Cancel has the `--line` border and `--fg` text; confirm has `--danger` text and `--danger` border; no solid fill
- [ ] Body text is muted and readable (or `--fg` with the reason); the page behind is visibly dimmed
- [ ] The three dialogs were opened on screen by the QE (this closes the gap left by the last change); screenshots opened
- [ ] `demo/index.html` and the Chakra build are rebuilt from this `prototype/index.html`; no px/rem font-size literal added

## Rules that apply
- CLAUDE.md › Prototype: same change as the app, rebuild demo and Chakra, restart a hand-started :5183 preview, parity informational here. Compare against the Chakra build or `demo/index.html`, never the raw prototype.
- docs/ui-spec.md §1 (tokens only for font size) and §3 (44px).
- Start servers in the background and stop them by task; never `pkill -f vite`.
