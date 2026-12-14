# FB-6 · Copy select placeholder fits at 320px (fix round 1)
Dev: dev-2 · QE: qe-2 · Wave: 4 · Lane: [ui] · Tasks: 6.1, 6.2, 6.3 · Depends on: none (branch from `change/simplify-workout-assignment`)

## Goal
At 320px the copy select's placeholder `Chọn giáo án hoặc bài đã giao…` must end in an ellipsis inside the field instead of being cut off.

## Scenarios (test names, exact)
None. This is a layout fix on a screen the change touched; it has no scenario. (TL decision, recorded in `report.md`: the day chips are NOT part of this FB, see Contract.)

## Contract
- **Corrected after the dev's DOM check (TL, fix round 1).** The first version of this card used `.assign-form .field > select`. It matches nothing: `apps/web/src/shared/ui/Select.tsx` wraps every select in `NativeSelect.Root display="contents"`, so the rendered chain is `label.field > div.chakra-native-select__root > select.chakra-native-select__field`. Measured at 320px in trial mode: `text-overflow` is `clip` and `scrollWidth` equals `clientWidth`. (The existing line ~212 rule `.assign-form .field > select … { min-width: 0 }` has the same problem and does nothing; leave it alone.)
- Edit `apps/web/src/shared/styles/app.css`: add one new rule right after line ~212: `.assign-form label.field select { text-overflow: ellipsis; }`. Use a descendant selector (no `>`), scoped to `label.field`: the copy select and `Giao cho` are inside `label.field`, while the exercise rows are in a `div.field`, so `.assign-exercise select` (line ~231, its own ellipsis and `padding-right: 22px`) is not touched. If the placeholder still runs under the arrow at 320px, add `padding-right: 28px` to the same rule. No markup change, no new class.
- Check the rule really applies before you commit: in the browser devtools or by script, `getComputedStyle` of the copy select has `text-overflow: ellipsis`, and the text now ends in `…` at 320px.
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
- [ ] Only `app.css` changed, by one added rule `.assign-form label.field select` (and at most one `padding-right`)
- [ ] At 320px the copy select text ends in `…` and does not run past the field, light and dark; screenshot opened
- [ ] At 360px the copy select ends in `…` (no clipping without the ellipsis); at 768 and 1280px the placeholder is fully visible; screenshots opened. (Amended by the TL: an ellipsis at 360px is accepted, the change does not need the placeholder fully visible there.)
- [ ] The select is still at least 44px tall and the rows, `×`, `↑` `↓` and day chips are unchanged
- [ ] `layout.spec.ts` passes with `--workers=1`; type check passes

## Rules that apply
- `docs/ui-spec.md` §3: everything tappable at least 44px tall; adjacent buttons 8px apart.
- Spacing and radii from tokens only; no new colour.
