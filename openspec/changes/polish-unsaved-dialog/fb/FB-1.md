# FB-1 · Confirm dialog: app look, buttons fit
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2 · Depends on: none

## Goal
The shared `ConfirmDialog` looks like the app's cards (title, text, spacing, radius) and its buttons never overflow the dialog at 320px and 360px.

## Scenarios (test names, exact)
None owned (looks only; no spec delta). The existing tests that use the dialog are the guard and must stay green unchanged: `apps/web/src/features/assignments/assign.test.tsx` (dialogs `Bỏ bài đang soạn?` and `Bỏ thay đổi?`, found by role `dialog` and name, buttons by name).

## Contract (copied from design.md)
- Props and behaviour of `ConfirmDialog` do not change: `{ title, children?, onClose, onConfirm?, loading?, confirmLabel?, cancelLabel? }`. Same button order (cancel first), same labels, same `onOpenChange` rule. The dialog keeps role `dialog` named by its title.
- Card: width `min(100% - 2 * var(--sp-4), 380px)` (never wider than the viewport), `--surface` background, 1px `--line` border, the app's card radius (`--r-card`), padding `--sp-4`, gap `--sp-3` between title, body and footer. Chakra's own default padding on header/body/footer goes (set to 0; the card pads).
- Title: `--fs-h2` (18/24, 800), left aligned. Body text: `--fs-body`. A photo in the body (`PhotoParts.tsx`) stays inside the width.
- Footer: a row that wraps (`flex-wrap: wrap`, gap `--sp-2`, justify end); each button `min-height: 44px`, `min-width: 0`, `flex: 1 1 auto` so a label that does not fit beside the other goes to its own full-width line. Nothing is cut at 320px.
- Colours unchanged: cancel ghost/outline as `ActionButton` gives it, confirm `tone="danger"`. Tokens only: no px/rem font sizes, no new colour (docs/ui-spec.md §1).

## Files
Edit: `apps/web/src/shared/ui/ConfirmDialog.tsx` (style props on `Dialog.Content`, `Dialog.Header`, `Dialog.Title`, `Dialog.Body`, `Dialog.Footer`). Only if a style cannot be set by props: `apps/web/src/shared/styles/app.css` (a class used by `ConfirmDialog.tsx`). Touch nothing else.

## Pattern to follow
`apps/web/src/shared/ui/Panel.tsx` and the `.photo-dialog` / `.card` rules in `apps/web/src/shared/styles/app.css` for the card look (border, radius, padding tokens); the Chakra slot-recipe overrides in `apps/web/src/shared/ui/theme.ts` show how tokens such as `var(--line)` are written.

## Steps
1. No red test: this FB changes looks only. Run the guard test and see it green before you start: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx`.
2. Edit `ConfirmDialog.tsx` per the Contract. Commit once: `feat(FB-1): confirm dialog follows the app look and its buttons fit`
3. Run the guard test and the type check again (green). Then check by eye, with `npm start` (trial mode, http://localhost:5173) started in the background, at 320, 360 and 768px wide, light and dark (screenshot each, open the screenshots):
   - Giao bài as the leader: open a workout, change a number, tap `← Giao bài` → `Bỏ thay đổi?`; also `Bỏ bài đang soạn?` (new workout, add a day, back) and `Chép đè bài đang soạn?` (change a row, then pick a copy source);
   - Hồ sơ → `Khôi phục dữ liệu mẫu` (trial mode);
   - a photo opened (`Ảnh phóng to`), as the owner so `Xác nhận xóa` shows and as someone else so `Đóng` shows.
   Stop the server by its task, never `pkill -f vite`.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `ConfirmDialog.tsx` (and at most `app.css`) changed; one `feat(FB-1)` commit; no test file edited, no `.skip`/`.only`
- [ ] `Bỏ thay đổi?` at 320px and 360px, light and dark: both buttons fully inside the dialog, none cut; wrapped or stacked is fine
- [ ] The dialog is never wider than the screen minus `--sp-4` each side, with no horizontal scroll, at 320, 360 and 768px
- [ ] Title reads at the same size as a card title (`--fs-h2`), body at `--fs-body`; the dialog has the card's border and radius, in light and dark
- [ ] Every button in the dialog is at least 44px tall
- [ ] The other users still look right and fit: `Bỏ bài đang soạn?`, `Chép đè bài đang soạn?`, `Khôi phục dữ liệu mẫu`, `Ảnh phóng to` with and without delete; the photo stays inside the dialog
- [ ] Labels, order of buttons and focus behaviour unchanged (Esc and click outside still close it, except while `loading`)
- [ ] `assign.test.tsx` green and type check green
- [ ] Screenshots opened by the QE at 320, 360, 768px, light and dark

## Rules that apply
- docs/ui-spec.md §1: font sizes by token only; smallest text 11px. §3: tappable at least 44px.
- The buttons never read `Hủy` for the unsaved-changes question: the labels come from the callers and do not change.
- Business rules are not touched; the client only renders.
- Start servers in the background and stop them by task.
