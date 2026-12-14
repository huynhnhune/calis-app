# FB-1 · Comment toggle is a 44px target (app + e2e check)
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] with its [e2e] test · Tasks: 1.1, 1.2 · Depends on: none

## Goal
The Nhóm feed's comment toggle is at least 44px tall at 320-390px while the four emoji pills stay 40px.

## Scenarios (test names, exact)
No new spec scenario (looks only). Test to write, exact name, in `apps/web/e2e/layout.spec.ts`:
- `Narrow phone: Nhóm comment toggle is a 44px target` (header `// spec: openspec/specs/app-shell — Mobile layout / Narrow phone`)

## Contract (copied from design.md)
- `GroupScreen.tsx` line 126: the comment toggle gets `className="react comment-toggle"` (only that button; the emoji pills keep `className="react"`). Nothing else changes (type, aria-expanded, onClick, text).
- `app.css`, a new line right after line 95: `.react.comment-toggle { min-height: 44px; }`
- `app.css` line 94: `.reacts { display: flex; gap: var(--sp-2); flex-wrap: wrap; align-items: center; }` (added mid-wave: otherwise the 44px toggle stretches the 40px pills to 44px when they share a line, seen at 390px).
- `layout.spec.ts` line 36: replace `el.classList.contains('react') ? 40 : 44` by `el.classList.contains('react') && !el.classList.contains('comment-toggle') ? 40 : 44`.
- New test: `test.use` is file-level 360x780; inside the test loop over widths `[320, 360, 390]`: call `await page.setViewportSize({ width, height: 700 })` before `openAs(page, 'Leo', 'group')`. Then, for each scheme of `['light', 'dark', 'light']`... use `['dark', 'light']`: `await page.emulateMedia({ colorScheme })`, `await page.waitForTimeout(200)`, measure in `page.evaluate`: `toggles` = heights of visible `button` elements whose trimmed text starts with `Bình luận`; `pills` = heights of visible `button.react[aria-pressed]`. Assert `toggles.length > 0`, every toggle `>= 44`, `pills.length > 0`, every pill `Math.round(h) === 40`.

## Files
Edit: `apps/web/src/features/community/GroupScreen.tsx` · `apps/web/src/shared/styles/app.css` · `apps/web/e2e/layout.spec.ts` · Touch nothing else.

## Pattern to follow
`apps/web/e2e/layout.spec.ts` lines 26-50 (the `page.evaluate` measuring and the `visible` helper; copy that helper into the new test) and `apps/web/e2e/helpers.ts` (`openAs`).

## Steps
1. Write the new test ONLY (do not touch `GroupScreen.tsx`, `app.css`, or line 36 yet). Run it; it must FAIL because toggles are 40px. Commit: `test(FB-1): comment toggle is a 44px target`
2. Apply the three edits in the Contract. Run the new test (green), then the whole file `layout.spec.ts` (green). Run the type check. Commit: `feat(FB-1): comment toggle is at least 44px tall`

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm run e2e -w @calis/web -- --workers=1 layout.spec.ts` (new test only: add `-g "Nhóm comment toggle"`) · Type check: `npm run typecheck`
(Playwright starts its own servers. Do not run the full e2e or unit suites.)

## Reach
`/?as=Leo#group` in trial mode: tab Nhóm → Bảng tin (the default). Each feed post ends with the reaction row: four emoji pills then `Bình luận` or `Bình luận <n>`.

## Acceptance (QE checks each line)
- [ ] Only the three listed files changed; `test(FB-1)` commit before `feat(FB-1)`; no `.skip`/`.only`; test name exact
- [ ] The test failed on the `test` commit (QE checks out that commit and runs it) and passes on the `feat` commit
- [ ] Computed `min-height` of every `button` with text `Bình luận…` on Nhóm → Bảng tin is `44px` (and height >= 44px) at 320, 360 and 390px, light and dark, with and without a count
- [ ] The four emoji pills (`button.react[aria-pressed]`) are still exactly 40px tall at the same widths
- [ ] No horizontal scroll at 320px; the reaction row still wraps without cutting a button; wording, order and click behaviour (opens/closes comments, `aria-expanded` toggles) unchanged
- [ ] Whole `layout.spec.ts` green; type check green

## Rules that apply
- docs/ui-spec.md §3: everything tappable at least 44px, reactions (emoji pills) 40px; adjacent buttons at least 8px apart.
- No new token or colour; the literal `44px` is how `app.css` already writes it.
- Start servers in the background and stop them by task; never `pkill -f vite`.
