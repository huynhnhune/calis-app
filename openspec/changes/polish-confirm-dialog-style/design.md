# Design: polish-confirm-dialog-style

Looks only. No scenario, no spec delta (`skip_specs`). Fast lane: no PO, no SA. Builds on `polish-unsaved-dialog` (the branch starts from `change/polish-unsaved-dialog`, which holds the merged `ConfirmDialog` card and wrapping buttons).

## Problem
Stakeholder: "thiết kế lại pop up này cho đúng style hiện tại của app và đẹp". The screenshot (`Bỏ bài đang soạn?`, dark mode, phone) shows the card from the last change, but:
- `Tiếp tục soạn` is a bare text with no outline, and `Bỏ bài này` a box with a near-black outline: the buttons do not look like the app's `.btn`.
- The two buttons have different widths.
- The body text is full-strength like the title, and the dim behind the dialog is weak, so the dialog does not read as a layer over the app.

## Facts found (read, not guessed)
- `apps/web/src/shared/ui/ConfirmDialog.tsx` styles the Chakra `Dialog` by props; `ActionButton` with `tone="ghost"` (cancel) and `tone="danger"` (confirm) gives Chakra's ghost and outline variants, not the app's classes.
- The app's buttons (`app.css` lines 28–35): `.btn` is 48px tall, `--r-btn`, 1px `--line` border, `--surface` background, `--fg` text, `--fs-small` weight 600. `.btn.danger` is only `color: var(--danger)`: the app has no solid danger fill anywhere, so the confirm button is outlined, in the danger colour. `ActionButton` with `className="btn"` renders the app's look (`AssignScreen.tsx` does this for `btn sm`, `btn ghost back`).
- `.confirm-btns` (`app.css` line 68; used in `CalendarScreen.tsx` line 151) is a `1fr 1fr` grid with gap `--sp-2`. The prototype has the same class (line 431, `1fr 1fr` from line 445), but there it is `auto-fit` first and also has `padding-block: 11px` on its buttons; the dialog must set its own `1fr 1fr` and `padding` explicitly, not rely on it.
- Headings: `h2, h3` use `--font-display`, weight 800, `letter-spacing: -.01em`, `text-wrap: balance`; `h3` is `--fs-h2` / `--lh-h2` (`app.css` lines 5–7). Chakra's `Dialog.Title` is an `h2` that gets none of this.
- `.muted { color: var(--muted) }` exists. Light `--muted` `#58665f`, dark `#97a59d`.
- The backdrop: the app's native dialog uses `#000b` (`.photo-dialog::backdrop`); the prototype's `.modal-bg` uses `rgba(0,0,0,.45)`. There is no scrim token. A tint from `--fg` would lighten the page in dark mode, so the dim stays black-based: Chakra's own palette token `blackAlpha.600` in the app, `rgba(0,0,0,.6)` in the prototype's existing `.modal-bg` rule (a value change, not a new variable).

## Target look (app and prototype alike)
- Card (unchanged from last change): `--surface`, 1px `--line`, `--r-card`, padding `--sp-4`, gap `--sp-3`, width `min(100% - 2 * --sp-4, 380px)`.
- Backdrop: black at 60% (`blackAlpha.600` / `rgba(0,0,0,.6)`).
- Title: the app's heading: `--font-display`, weight 800, `letter-spacing: -.01em`, `--fs-h2` / `--lh-h2`, left, `text-wrap: balance`, no uppercase.
- Body: `--muted`, `--fs-body` / `--lh-body`. If it does not read in light or dark (contrast under 4.5:1 on `--surface`), keep `--fg` for the text and say so in the hand-over.
- Buttons: a `1fr 1fr` grid, gap `--sp-2`, both `min-height: 48px`, `min-width: 0`, labels may wrap to two lines inside the button (no overflow). Cancel (left): the app's `.btn`: `--line` border, `--surface` fill, `--fg` text. Confirm (right): `.btn.danger`: same box, text in `--danger`, and its border in `--danger` too (the only addition, so it reads as the risky choice; no solid fill because the app has none). The confirm button keeps its loading spinner; a dialog with no `onConfirm` shows one full-width button (`grid-column: 1 / -1`).
- `Dialog.Positioner` stays centred; nothing else moves.

## Unchanged
Labels, button order (cancel left), role and name of the dialog, `onOpenChange`, Esc and outside click, the `loading` guard, the prop API of `ConfirmDialog`. Tests: `assign.test.tsx` finds the dialog by role and name and the buttons by name; it stays green unchanged.

## Files
| FB | Lane | Edit |
|---|---|---|
| FB-1 | [ui] | `apps/web/src/shared/ui/ConfirmDialog.tsx`. Only if a rule cannot be a prop or an existing class, `apps/web/src/shared/styles/app.css` (a small class for the confirm button's danger border). |
| FB-2 | [proto] | `prototype/index.html` (`.modal`, `.modal-bg` rules and the pending dialog's button classes); generated `demo/index.html` |

One wave, no shared file.

## Checks
At 320, 360 and 768px, light and dark, screenshots opened, for these dialogs: `Bỏ thay đổi?`, `Bỏ bài đang soạn?`, `Chép đè bài đang soạn?` (Giao bài, leader); `Khôi phục dữ liệu mẫu` (Hồ sơ, trial); `Ảnh phóng to` (a photo, owner and not owner). Buttons equal width and 48px tall, nothing cut, no horizontal scroll, the page behind clearly dimmed, body text readable. The prototype's three unsaved-changes dialogs are opened on screen this time (last change left them unchecked). `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` and `npm run typecheck` green. `visual:compare` informational.
