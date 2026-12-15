# Design: fix-comment-button-tap-target

Looks only. No scenario, no spec delta. Fast lane: no PO, no SA. The BR is approved (stakeholder, 2026-12-15).

## Facts (read, not guessed)
- App: `apps/web/src/features/community/GroupScreen.tsx` line 126: the comment toggle is `<ActionButton type="button" className="react" aria-expanded=...>`. `app.css` line 95: `.react { min-height: 40px ... }` (also used by the emoji pills, line ~122, `aria-pressed`).
- Prototype: `prototype/index.html` line 1269: `<button class="react" data-act="cm" ...>Bình luận...</button>`; `.react{min-height:40px}` at line 602 (touch-target block).
- `app.css` writes 44px as a literal (lines 30, 39, 44, 52); there is no token. Use the literal.
- `apps/web/e2e/layout.spec.ts` line 36 measures every control but allows `.react` at 40px: that hides this bug.

## Decision
Keep `.react` untouched and add a second class `comment-toggle` on the toggle only (`className="react comment-toggle"`). A more specific rule raises the height:
- App `app.css`, right after line 95: `.react.comment-toggle { min-height: 44px; }`
- Prototype `index.html`: class `react comment-toggle` on the `data-act="cm"` button only; line 602 becomes `.react{min-height:40px}.react.comment-toggle{min-height:44px}`.
Mid-wave addition (2026-12-15): the `.reacts` flex row also gets `align-items: center` (prototype `index.html` line 144; app `app.css` line 94), because a 44px toggle on the same line otherwise stretches the 40px emoji pills to 44px (seen at 390px). ui-spec §3 keeps pills at 40px.

Specificity (two classes) beats `.react` in either file's order. Padding, border, radius, font, aria and click handlers stay.

## Test (FB-1, `apps/web/e2e/layout.spec.ts`)
- Change the audit's exemption from `.react` to `.react:not(.comment-toggle)` (so the pill rule is "emoji pills only").
- New test `Narrow phone: Nhóm comment toggle is a 44px target` (header `// spec: openspec/specs/app-shell — Mobile layout / Narrow phone`): viewports 320, 360 and 390 (width x 700, loop), `openAs(page, 'Leo', 'group')`, the feed tab is the default. Measure with `page.evaluate`: all buttons whose text starts with `Bình luận` and all `.react[aria-pressed]` (emoji pills). Assert: at least 1 toggle found; every toggle `getBoundingClientRect().height >= 44`; at least 1 pill found and every pill height is exactly 40 (rounded). Repeat with `page.emulateMedia({ colorScheme: 'dark' })`, then `light`. It fails before the fix (toggles 40px) and passes after.

## Files
| FB | Lane | Edit |
|---|---|---|
| FB-1 | [ui]+[e2e] | `apps/web/src/features/community/GroupScreen.tsx`, `apps/web/src/shared/styles/app.css`, `apps/web/e2e/layout.spec.ts` |
| FB-2 | [proto] | `prototype/index.html`, generated `demo/index.html` |

One wave, no shared file.

## Checks
At 320, 360 and 390px, light and dark: toggle with and without a count >= 44px, pills 40px, no horizontal scroll, row still wraps. `npm run check` green; `npm run e2e -w @calis/web -- --workers=1` green; `visual:compare` informational.
