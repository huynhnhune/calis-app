# FB-1 · Confirm dialog in the app's style
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2 · Depends on: none

## Goal
The shared `ConfirmDialog` shows the app's heading, muted body text, two equal 48px buttons styled like the app's own (`.btn`, and `.btn.danger` with a danger border) and a clearly dimmed backdrop.

## Scenarios (test names, exact)
None owned (looks only; no spec delta). Guard, must stay green unchanged: `apps/web/src/features/assignments/assign.test.tsx` (dialogs by role `dialog` and name; buttons by name).

## Contract (copied from design.md, "Target look")
- Card stays as it is now (`--surface`, 1px `--line`, `--r-card`, padding `--sp-4`, gap `--sp-3`, width `min(100% - 2 * var(--sp-4), 380px)`).
- Backdrop: `Dialog.Backdrop` with background `blackAlpha.600` (Chakra's own token; no new colour value).
- Title: `fontFamily="var(--font-display)"`, weight 800, `letterSpacing="-.01em"`, `fontSize="var(--fs-h2)"`, `lineHeight="var(--lh-h2)"`, left, `textWrap="balance"` (this is what `h3` gets in `app.css` lines 5–7).
- Body: `color="var(--muted)"`, `--fs-body` / `--lh-body`. If muted text does not read in light or dark (under 4.5:1 on `--surface`), keep `var(--fg)` and say so in the hand-over.
- Footer: `display="grid"`, `gridTemplateColumns="1fr 1fr"`, `gap="var(--sp-2)"`, padding 0 (as `.confirm-btns` in `app.css` line 68). Do not use `flexWrap` any more. With no `onConfirm` the single button spans both columns (`gridColumn="1 / -1"`).
- Cancel (left): `ActionButton className="btn"` (the app's look: 48px, `--line` border, `--surface` fill, `--fg` text). Confirm (right): `ActionButton className="btn danger"` with `tone="danger"` kept only if it does not turn the text or border back to Chakra's; its border colour is `var(--danger)`, its text `var(--danger)`. No solid fill. Both `minWidth={0}`; a long label wraps inside the button (`whiteSpace="normal"`), nothing overflows.
- Unchanged: props `{ title, children?, onClose, onConfirm?, loading?, confirmLabel?, cancelLabel? }`, labels, order, `onOpenChange` (Esc, outside click, `loading` guard), the `disabled={loading}` on cancel, `loading` on confirm.

## Files
Edit: `apps/web/src/shared/ui/ConfirmDialog.tsx`. Only if the danger border cannot be done with a prop or the existing `.btn.danger`: `apps/web/src/shared/styles/app.css` (one rule, for example `.btn.danger.confirm { border-color: var(--danger); }`, with the class added in `ConfirmDialog.tsx`). Touch nothing else.

## Pattern to follow
`AssignScreen.tsx` lines 379 and 413 (`ActionButton className="btn …"`); `CalendarScreen.tsx` line 151 (`.confirm-btns`); `app.css` lines 5–7 (headings), 28–35 (`.btn`), 68 (`.confirm-btns`).

## Steps
1. No red test (looks only). Run the guard test and see it green first: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx`.
2. Edit per the Contract. Commit once: `feat(FB-1): confirm dialog follows the app's heading and button style`
3. Run the guard test and the type check (green). Then check by eye with `npm start` in the background (http://localhost:5173, trial mode) at 320, 360 and 768px, light and dark, opening and looking at each screenshot:
   - Giao bài as leader: open a workout, change a number, tap `← Giao bài` → `Bỏ thay đổi?`; a new workout with a day added, back → `Bỏ bài đang soạn?`; change a row, then pick a copy source → `Chép đè bài đang soạn?`;
   - Hồ sơ → `Khôi phục dữ liệu mẫu` (trial mode);
   - a photo opened: as owner (`Hủy` and `Xác nhận xóa`), then confirm-delete state, and as someone else (`Đóng` only, one full-width button).
   Stop the server by its task, never `pkill -f vite`.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `ConfirmDialog.tsx` (and at most one rule in `app.css`) changed; one `feat(FB-1)` commit; no test file edited, no `.skip`/`.only`
- [ ] Two buttons of equal width, each at least 48px tall, side by side at 320, 360 and 768px, light and dark; none cut; a long label wraps inside its button
- [ ] Cancel looks like the app's `.btn` (visible `--line` border, `--surface` fill, `--fg` text); confirm has `--danger` text and `--danger` border; no solid fill
- [ ] Title uses the app's heading style (display font, 800, `--fs-h2`); body in the muted colour and readable in light and dark (or `--fg` with the reason in the hand-over)
- [ ] The page behind is visibly dimmed (60% black) so the dialog reads as a layer
- [ ] The dialog without `onConfirm` (`Ảnh phóng to` for a non-owner) shows one full-width `Đóng` button
- [ ] Labels, order (cancel left), role and name, Esc and outside click (not while `loading`), spinner on confirm unchanged
- [ ] `assign.test.tsx` and the type check green; no horizontal scroll; the five dialogs listed in Steps all opened and screenshots opened by the QE

## Rules that apply
- docs/ui-spec.md §1: tokens only for font sizes, smallest text 11px. §3: tappable at least 44px (buttons here 48px).
- Use only existing tokens and classes; no new hex, no new `rem`/`px` font size.
- The buttons never read `Hủy` for the unsaved-changes question: labels come from the callers and do not change.
- Start servers in the background and stop them by task.
