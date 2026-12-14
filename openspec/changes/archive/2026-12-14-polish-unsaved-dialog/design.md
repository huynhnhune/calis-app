# Design: polish-unsaved-dialog

Looks-only change. No scenario, no spec delta, no behaviour change: the question, its words and its buttons stay as `docs/ui-spec.md` §5 (Giao bài, "Dropping unsaved work") says.

## Stakeholder's words
"pop up này thiết kế hơi kỳ, chưa đồng bộ và bị lỗi tràn màn hình" (this pop-up's design is odd, not consistent with the rest, and it overflows the screen). Screenshot: `Bỏ thay đổi?` on a ~390px phone; the right button `Bỏ thay đổi` is cut at the dialog's right edge; the title is much bigger than any title in the app.

## Reading acted on (not confirmed with the stakeholder)
1. Overflow: the two buttons must fit inside the dialog at 320 and 360px (wrap or stack, never cut).
2. "Đồng bộ" = the dialog looks like the app's own cards and sheets (title at `--fs-h2`, text at `--fs-body`, the app's radius, border and spacing tokens), and the unsaved-changes dialog looks like the other confirm dialogs. All of them are one component, `ConfirmDialog`, so the fix is made there once.
3. The prototype's pending dialog (`prototype/index.html` in `vEditor`, class `modal`) shows the same look.
If "đồng bộ" means something else (for example a different design for every dialog), say so before FB-1 is built.

## Facts found
- `apps/web/src/shared/ui/ConfirmDialog.tsx` renders Chakra `Dialog` with the library's default look: `Dialog.Content` has no width, margin, radius or border of ours; `Dialog.Title` uses Chakra's large heading size (no `--fs-*` token); `Dialog.Footer` is a non-wrapping flex row with Chakra's own padding, so two long labels do not fit on a phone. `theme.ts` has no dialog recipe.
- Used by `AssignScreen.tsx` (`Bỏ thay đổi?`, `Bỏ bài đang soạn?`, `Chép đè bài đang soạn?`), `ProfileScreen.tsx` (`Khôi phục dữ liệu mẫu`, trial only) and `PhotoParts.tsx` (`Ảnh phóng to`, with a photo in the body and `Đóng` or `Hủy` / `Xác nhận xóa`).
- `docs/ui-spec.md` has no dialog rule. §1: no `rem`/`px` literals for font size, tokens only; §3: tappable at least 44px.
- The prototype's dialog is `.modal-bg` + `.card.modal` (max-width 380px) with `.row` of two `.grow` buttons, which do not wrap either.
- Tests that must stay green: `apps/web/src/features/assignments/assign.test.tsx` (dialogs found by role `dialog` and name; buttons by name).

## Target layout (both app and prototype)
- A centred card: width `min(100% - 2 × --sp-4, 380px)`, the app's card radius, 1px `--line` border, `--surface` background, padding `--sp-4`, gap `--sp-3` between title, text and buttons; it never wider than the viewport.
- Title: `--fs-h2` (18/24, 800), sentence case, left aligned. Text: `--fs-body`. A photo in the body stays within the width (`max-height: 70vh`, as today).
- Buttons: a row that wraps (`flex-wrap`, gap `--sp-2`), each button at least 44px tall, `min-width: 0`. When the two labels do not fit side by side they stack, full width, the question's safe answer (`Tiếp tục sửa`) first as today's order. At 360px and wider with these labels they may share one row; at 320px they must not be cut either way.
- Colours as today: the cancel button outlined, the confirm button in the danger colour; the focus ring on the first button stays (it is the keyboard focus, not decoration).
- Dark and light use tokens only; no new colour.

## Files
| FB | Lane | Edit |
|---|---|---|
| FB-1 | [ui] | `apps/web/src/shared/ui/ConfirmDialog.tsx`; only if the component's props cannot do it, `apps/web/src/shared/styles/app.css` (a class on the dialog parts) |
| FB-2 | [proto] | `prototype/index.html`; generated `demo/index.html` |

One wave: the files are disjoint. No test file changes: the existing tests already cover the buttons and names; layout is a visual check.

## Checks
At 320, 360 and 768px, light and dark, screenshots opened:
- `Bỏ thay đổi?` and `Bỏ bài đang soạn?` and `Chép đè bài đang soạn?` (Giao bài, leader);
- `Khôi phục dữ liệu mẫu` (Hồ sơ, trial mode);
- `Ảnh phóng to` (a photo opened, with and without the delete confirmation).
No horizontal scroll, no cut button, every button at least 44px tall, text not under 11px. `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` green; type check green. Prototype: the same dialog at the same widths; `visual:compare` is informational.
