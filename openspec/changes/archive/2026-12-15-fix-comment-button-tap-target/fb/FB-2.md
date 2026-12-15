# FB-2 · Prototype: comment toggle is a 44px target
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 2.1, 2.2 · Depends on: none (it copies the contract in design.md, not FB-1's code)

## Goal
The prototype's comment toggle is at least 44px tall; its emoji pills stay 40px, matching the app after FB-1.

## Scenarios (test names, exact)
None. The prototype has no unit tests; the check is by hand.

## Contract (copied from design.md)
- `prototype/index.html` line ~1269: only the `data-act="cm"` button changes, `class="react"` becomes `class="react comment-toggle"`. The emoji pill buttons (`data-act="react"`) and everything else on the line stay.
- Line ~602 `.react{min-height:40px}` becomes `.react{min-height:40px}.react.comment-toggle{min-height:44px}`.
- Mid-wave addition: line 144 `.reacts{display:flex;gap:var(--sp-2);flex-wrap:wrap}` gets `;align-items:center` (otherwise the 44px toggle stretches the 40px pills to 44px when on one line, seen at 390px).
- No new colour, token or seed change (`ver` stays).

## Files
Edit: `prototype/index.html` · Generated, committed: `demo/index.html` (by `python3 scripts/build_demo.py`) · Touch nothing else. `prototype/chakra/dist` is git-ignored: rebuild it, do not commit it.

## Pattern to follow
The touch-target block of `prototype/index.html` (lines ~597-606).

## Test rule
No unit tests, so no red run. Two commits: `feat(FB-2): prototype comment toggle is 44px`, then `chore(FB-2): rebuild demo` (the regenerated `demo/index.html`).

## Steps
1. Edit `prototype/index.html` per the Contract. Open the prototype (or the rebuilt demo) at 320px: Nhóm → Bảng tin, and read in the browser the computed height of the `Bình luận` buttons (>= 44px) and of the emoji pills (40px). Commit: `feat(FB-2): prototype comment toggle is 44px`
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Restart a :5183 preview if one was started by hand. Commit `demo/index.html`: `chore(FB-2): rebuild demo`
3. Informational: `npm run visual:compare -w @calis/web -- --workers=1` on a tree that has FB-1 (the TL runs it after both merges); note it as pending in the hand-over.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Build: `python3 scripts/build_demo.py` · `npm run build -w @calis/chakra-prototype` · Parity (informational): `npm run visual:compare -w @calis/web -- --workers=1`

## Reach
Open `prototype/index.html` (or `demo/index.html`) as the default member → tab Nhóm → Bảng tin; each post's last row is four emoji pills then `Bình luận` / `Bình luận <n>`.

## Acceptance (QE checks each line)
- [ ] Only `prototype/index.html` and `demo/index.html` changed; the `feat` commit comes before the `chore` commit
- [ ] Computed `min-height` of the `button[data-act="cm"]` buttons is `44px` and their height >= 44px at 320, 360 and 390px, light and dark, with and without a count
- [ ] The emoji pills (`button[data-act="react"]`) are still 40px tall
- [ ] Wording, order, `data-act` handlers unchanged; no horizontal scroll at 320px
- [ ] `demo/index.html` rebuilt from the prototype (contains `comment-toggle`); `npm run build -w @calis/chakra-prototype` succeeds

## Rules that apply
- docs/ui-spec.md §3 (44px, reactions 40px); CLAUDE.md "Prototype" steps 1-4.
- Spec and app rules win over prototype looks; compare against the Chakra build or `demo/index.html`, never the raw prototype.
