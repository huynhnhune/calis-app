# FB-6 · Copy select placeholder fits at 320px (fix round 1)
Dev: dev-2 · QE: qe-2 · Wave: 4 · Lane: [ui] · Tasks: 6.1, 6.2, 6.3 · Depends on: none (branch from `change/simplify-workout-assignment`)

## Goal
At 320px the copy select's placeholder `Chọn giáo án hoặc bài đã giao…` must end in an ellipsis inside the field instead of being cut off.

## Scenarios (test names, exact)
None. This is a layout fix on a screen the change touched; it has no scenario. (TL decision, recorded in `report.md`: the day chips are NOT part of this FB, see Contract.)

## Contract
- Edit one rule in `apps/web/src/shared/styles/app.css`: `.assign-form .field > select, .assign-exercise > * { min-width: 0; }` (line ~212). Add a new rule right after it: `.assign-form .field > select { text-overflow: ellipsis; }`. If the text is still cut at 320px without an ellipsis, also give that select `padding-right: 28px` (room for the arrow) like `.assign-exercise select` does (line ~231). Do not change any other rule, class or markup.
- Not in this FB (do not touch): the day chips (`.daypick, .dategrid`, `.dc`). They are already `min-height: 44px` as `docs/ui-spec.md` §3 requires (the rule is height); seven columns in a 264px card cannot be 44px wide at 320px without a new layout, which is a design decision for the stakeholder.

## Files
Edit: `apps/web/src/shared/styles/app.css` · Touch nothing else.

## Pattern to follow
`.assign-exercise select { padding-left: var(--sp-2); padding-right: 22px; text-overflow: ellipsis; … }` in the same file (line ~231).

## Test rule
A pixel width is not unit-testable here, so there is no test commit and no red run. The check is: the dev's hand check at 320px and 360px in light and dark (`npm start`, open Giao bài, tap a `+` cell, look at the copy select), plus qe-2's screenshots at 320, 360, 768 and 1280px, opened and looked at. One commit: `fix(FB-6): copy select placeholder ends in an ellipsis`.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Check: `npm start` in the background (stop it by task, never `pkill -f vite`), then look at http://localhost:5173 at 320px. Type check: `npm run typecheck`. Regression: `npm run e2e -w @calis/web -- --workers=1 layout.spec.ts`.

## Acceptance (QE checks each line)
- [ ] Only `app.css` changed, by one added rule (and at most one `padding-right`)
- [ ] At 320px the copy select text ends in `…` and does not run past the field, light and dark; screenshot opened
- [ ] At 360, 768 and 1280px the select looks as before (placeholder fully visible), screenshots opened
- [ ] The select is still at least 44px tall and the rows, `×`, `↑` `↓` and day chips are unchanged
- [ ] `layout.spec.ts` passes with `--workers=1`; type check passes

## Rules that apply
- `docs/ui-spec.md` §3: everything tappable at least 44px tall; adjacent buttons 8px apart.
- Spacing and radii from tokens only; no new colour.
