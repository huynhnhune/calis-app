---
type: Reference
title: UI spec — type scale, colours, touch targets, spacing
description: The single source for typography, colour tokens, tap-target sizes and spacing used by the Calis web app and, later, the iOS app.
status: stable
tags: [design-system, css, accessibility]
---

# UI spec

The four member tabs use the same scale in the prototype and app. The web app defines the type and icon scale in `tokens.css` and the palette in the Chakra theme.

## 1. Type scale

One scale for the whole app. Be Vietnam Pro for headings, numbers and running text. Use tabular figures where numbers change. **The smallest text is 11px.**

| Token | Size / line height | Weight | Used for | Example |
|---|---|---|---|---|
| `--fs-display` | 48 / 52 | 800 | One hero number per screen | Strength score `1,16`, streak `23` |
| `--fs-h1` | 26 / 32 | 800 | Screen title | `Chào Leo` |
| `--fs-metric` | 28 / 32 | 800 | Metric values | `41 rep`, `69,2 kg` |
| `--fs-h2` | 18 / 24 | 800 | Card title, sentence case | `Bài hôm nay` |
| `--fs-title` | 16 / 21 | 800 | Row title, session line, doses; every input, select and text area (400) | `18:00 · Tập chung`, `4 × 12s` |
| `--fs-body` | 15 / 22 | 400–600 | Body text, exercise names | `Muscle-up negative` |
| `--fs-small` | 13 / 18 | 400–600 | Secondary lines, notes | `4 công viên · 2 tự tập` |
| `--fs-label` | 12 / 16 | 600–700 | Navigation, section and field labels | `NHÓM NÂNG CAO` |
| `--fs-caption` | 11 / 14 | 700 | Weekday letters and badges (minimum) | `T2 · NAY · THÊM` |

Rules:
- Every `font-size` uses a token; no `rem`/`px` literals, no inline `style="font-size:…"`, no per-element heading overrides.
- Numbers (`.num`) are 700 by default; metric and display values are 800. Be Vietnam Pro has a 400 weight, which Montserrat (600–800 only) did not, so a number without a weight would render thin.
- Every field is 16px because iOS Safari zooms into smaller ones.
- Values below 11px (`.55rem`, `.6rem`, …) are not allowed anywhere, including the bottom navigation on screens under 380px.

## 2. Colour tokens (light · dark)

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `--bg` | `#EDF0EB` | `#0E1311` | Page |
| `--surface` | `#FFFFFF` | `#161D19` | Cards |
| `--surface-2` | `#E2E7E0` | `#1F2823` | Tracks, inset blocks |
| `--line` | `#D0D8CF` | `#2B3630` | Borders, dividers |
| `--fg` | `#15201B` | `#E5EBE7` | Text |
| `--muted` | `#58665F` | `#97A59D` | Secondary text |
| `--accent` | `#1D6A4F` | `#5BC598` | Primary action, selected state, park sessions |
| `--accent-soft` | `#D5E8DD` | `#1C3A2D` | Selected backgrounds |
| `--flame` | `#A84412` | `#FF8A50` | Needs attention: streak, reminders, unassigned days, check-in |
| `--flame-soft` | `#FAE2D5` | `#3B2318` | Attention backgrounds |
| `--good` | `#1D6A4F` | `#5BC598` | Done, passed |
| `--danger` | `#A02C22` | `#FF9A91` | Destructive, failed |

Colour encodes state, never role. Orange appears only when something needs attention. The streak is flame everywhere it appears: the `Chuỗi` pill, the streak under the weekly ring, and the whole streak tile on Tôi (background, number, done days, today ring, link).

## 3. Icons and touch targets

Icons come from one set, Lucide through `react-icons/lu`, listed once in `apps/web/src/shared/icons.tsx`. The app renders them with `<Icon name>`; the prototype gets the same SVG as a generated `ICON` block (`npm run icons:sync -w @calis/web`), and `icons.test.tsx` fails when the two differ. No icon is drawn by hand on either side. Icons are 2px outline strokes, except the solid streak flame. Three sizes, each matched to the text beside it (about 1.2–1.4 × the text size); navigation is the exception because its icon is the main signifier.

| Token | Size | Beside | Used for |
|---|---|---|---|
| `--icon-inline` | 14px | 11–13px text | Flame in the streak line and pills |
| `--icon-row` | 18px | 15–16px text | Trophy in records, row icons in 36px tiles |
| `--icon-nav` | 22px | 12px label | Bottom navigation (icon : label 1.83) |
| `--icon-control` | 22px | 16px title | Session icon in its 38px tile |
| `--progress-ring` | 42px | 16 + 11 + 11px lines | Weekly ring |

- Chevrons are the `›` glyph at `--fs-metric` (28px), muted, the same size on every row; it reads as a 22px icon. `−` replaces it when a row is open.
- Nav labels are 12px at every width, including five tabs on a 360px screen. A selected tab uses the accent for icon and label.
- Primary buttons use mint `#5BC598` with dark text `#0C231A` in both modes. Disabled, they turn `--surface-2` with `--muted` text at full opacity, so the label (e.g. `Hoàn thành · 1/5`) stays readable.
- The header member picker keeps 32px on the right for its arrow and cuts long names with an ellipsis.

| Element | Minimum height | Radius |
|---|---|---|
| Primary button `.btn.pri` | 52px | 12px |
| Check-in `.btn.flame`, secondary `.btn` | 48px | 12px |
| Small button `.btn.sm`, chips, segmented controls, selects, inputs, list rows, day cells you tap | 44px | — |
| Emoji reaction `.react` | 40px (gap 8px) | pill |
| Comment toggle `.react.comment-toggle` | 44px | pill |
| Workout row `.ex` | 56px, checkbox 24px | — |
| Settings row `.menu-row` | 56px | — |

- Everything tappable is at least 44px tall; only the emoji reaction pills are 40px. The comment toggle (`Bình luận`) shares the pill look but is 44px, and the `.reacts` row centres its items so the pills stay 40px beside it.
- Read-only cells that cannot be tapped, such as the challenge check-in grid, are exempt from the 44px minimum: they are at least 22px square, keep the 11px text floor, and are never buttons.
- Adjacent buttons are at least 8px apart.
- Native `<select>` is redrawn (`appearance: none`) because Safari ignores its height otherwise.

## 4. Spacing and radius

| Token | Value | Use |
|---|---|---|
| `--sp-1` | 4px | Icon ↔ text |
| `--sp-2` | 8px | Between buttons |
| `--sp-3` | 12px | Inside cards |
| `--sp-4` | 16px | Screen gutter, between cards |
| `--sp-6` | 24px | Between large sections |
| `--r-sm` | 8px | Small elements |
| `--r-btn` | 12px | Buttons |
| `--r-card` | 16px | Cards |
| `--r-pill` | 999px | Pills, chips, avatars |

## 5. Content rules

- **Metric names are English** (Body Weight, Waist, Max Pull-ups, Max Push-ups, Max Dips, Plank, Dead Hang, Chest, Arm, Resting HR, Waist-to-Height, Strength Score). Descriptions and interface labels stay Vietnamese.
- **Group cover** is an 88px strip: at most 5 avatars plus `+n`, member count, one small button.
- **Profile tab** ends with a list of 56px rows (`Ngày tập`, `Chỉ số khác`, `Huy hiệu`, `Quyền riêng tư và cài đặt`) that expand in place. `Chỉ số khác` lists only the metrics that have no tile above it.
- **Notifications on the iOS app (Tôi → `Thông báo`).** When on, the row says `Thiết bị này đang nhận thông báo.` and then, in `small muted`, `Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.` When blocked, `Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.` and no button. The iOS app never shows the Home Screen hint.
- **Sign-in and sign-out labels.** The sign-in screen has the heading `Calis Lê Văn Tám` and one `btn pri` button `Đăng nhập bằng Google`; a cancelled or failed sign-in shows `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` (`err`, role alert). `Đăng xuất` is a `menu-row` in Tôi's `Cài đặt` panel after the notification settings (hidden in trial mode) and a `btn ghost` under `Vào nhóm` on the code entry; a failed sign-out reads `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.` With an unsaved workout the sign-out asks with the Giao bài confirm dialog (`Bỏ thay đổi?` / `Bỏ bài đang soạn?`).
- **Say it once per screen.** A fact appears in one place on a screen: a summary may stand above its detail only when the detail is folded away (the hero avatars above the folded "Cả nhóm" card). Examples kept out: who goes to the park in the day details (it is in "Cả nhóm"), the default title "Buổi tập chung" on session cards (the tab says it), a feed post's kind under a sentence that already names it, a challenge's minimum in its kind pill (it is under "Yêu cầu"), the streak pill in the profile header (the habit tile shows it), the "Kỹ năng cao nhất" tile (the skills card lists every ladder), a member's level both under their name and in the level picker.

- **Giao bài (leader): labels and layout.** The behaviour is in [`workout-assignment`](../openspec/specs/workout-assignment/spec.md); this rule keeps only the words and where they sit.
  - Ways in: a plan cell (`✓` assigned, `+` new), a workout's `Sửa`, the day card's select `+ Giao bài cho…`, `Giao bài này` on a lesson, `Giao bài riêng` on a member. Each of them opens the editor as a screen of its own in place of Giao bài. While it is open the plan, the day card, `← Lịch`, the heading `Giao bài` and the tabs `Giao bài · Thư viện · Thành viên` are hidden; the bottom navigation stays. A day header in the plan only shows that day. `✓` and `Sửa` open an existing workout; `+`, `+ Giao bài cho…` and `Giao bài riêng` open an empty one; `Giao bài này` holds the lesson. The plan hint `Bấm ô để giao hoặc sửa · ✓ đã giao · + chưa giao · – nghỉ` is unchanged.
  - Day card: the heading (`Hôm nay` or the date) over `n người tập · nghỉ: …` or `Cả nhóm nghỉ`, the day's workouts (`Chưa giao bài nào.`), then one select. The select is the same every day anyone trains (`Theo nhóm level`, then `Từng thành viên` as `Name · Level`) and is absent when everyone rests; the card's own controls never come and go with what is assigned.
    - A workout's name line: `Nhóm …` with who trains on later days, or a member's name with `· bài riêng`; `· nghỉ ngày này` when nobody it covers trains. At its right end, `x/y xong` (today and earlier) and `Sửa` (`Sửa bài của …`). Below it, the exercises and `Kết quả từng người` (`Kết quả` for a personal workout). No `Xóa` on the card.
  - Editor screen: the back control `← Giao bài`, `← Giáo án` or `← {member}` (by where it was opened from; class `btn ghost back`) sits above the heading `Bài mới` or `Sửa bài`. There is no `Hủy`: the primary button is the only button in the action row. The source line `Đang dùng …, sửa nếu cần.` appears only after a copy or a lesson from the library, never when a new workout opens. A new workout has one blank row, no note, and `Chọn ít nhất một bài.` under the disabled button. `Xóa bài` beside `Sửa bài`, confirmed inline (`Xác nhận xóa` / `Thôi`). A target with a workout that day reads `· đã có bài`, in `Giao cho` and in the day card's select; a level with nobody training that day reads `Nhóm … · nghỉ` in `Giao cho`, before `· đã có bài`. Notes: `Bài riêng thay bài của nhóm level người này trong ngày.`, and for another target `Bài của … vẫn giữ nguyên; đây sẽ là bài mới cho ….` The button names the result (`Giao bài`, `Giao bài cho n ngày`, `Lưu thay đổi`); a disabled one has its reason under it, in this order: days, then `Chọn ít nhất một bài.`, then the first wrong number. Assigning, saving and a confirmed delete go back to Giao bài, on the workout's first day when it is among the 7 days of the plan, and the day card says `Đã giao bài cho …`, `Đã lưu bài của …` or `Đã xóa bài.` A failed assign keeps the editor with the work and the reason.
  - Copy: the select keeps its label `Chép từ giáo án hoặc bài đã giao`. Copying over rows or a note changed by hand asks `Chép đè bài đang soạn?` (`Bài tập và ghi chú đã sửa sẽ được thay bằng ….`, buttons `Tiếp tục soạn` / `Tiếp tục sửa` and `Chép đè`); copying over untouched rows or an earlier copy does not ask. The select's long placeholder ends in `…` on a narrow phone.
  - Rows: the field label is `Bài tập`. Line 1 is the exercise select and `×` (`Xóa dòng n`); line 2 is the numbers with their words, `hiệp` and `rep` or `giây`, or `vòng` alone for a combo. There are no buttons to move a row; rows keep the order they were added or copied in. A wrong number marks its input in the danger colour and the reason reads `{Bài} ở dòng n: số … phải là số nguyên lớn hơn 0.`
  - Days: one by default; `+ Giao thêm ngày khác` (`Chọn ngày` when none is left) opens the quick picks (`Ngày chưa giao · 7 ngày tới`, `· 14 ngày tới`) and a 14-day grid (`· có bài`, `· nghỉ`). Days to be replaced are listed in the warning colour (`… đã có bài, bài mới sẽ thay bài cũ.`).
  - Dropping unsaved work (the back control asks only when there is something unsaved; an untouched workout goes back without asking; the bottom navigation never asks and keeps the draft until the page reloads): `Bỏ bài đang soạn?` (`… chưa giao`) or `Bỏ thay đổi?` (`… chưa lưu`), with more than two days counted, not listed. The buttons: `Tiếp tục soạn` / `Tiếp tục sửa` (never `Hủy`) and `Bỏ bài này` / `Bỏ thay đổi`.
- **Thư viện editors (2026-12-25).** The first reason a lesson or combo cannot be saved stands under its disabled button: `Nhập tên giáo án.` / `Nhập mã combo.`, then `Chọn ít nhất một bài.` (one empty row) or `Chọn bài ở dòng n hoặc xóa dòng đó.`, or `{Bài} ở dòng n: số … phải là số nguyên lớn hơn 0.` with the number in the danger colour. A combo row is a grid of exercise, 70px repetitions and 44px `×`, aligned at the bottom.
- **A screen that fails** shows `Màn hình này gặp lỗi. Tải lại trang để thử lại.` and `Tải lại trang` (`btn pri`) above the navigation, which stays.
- **Vice lead (2026-12-24).** The role label is `Vice lead` (the leader's is `Trưởng nhóm`; a member has none). It shows before the level on Tôi (`Vice lead · Nhóm Trung cấp`), as the label of the Lịch shortcut to Giao bài, and in the trial picker as `Name (vice lead)`. In Giao bài › Thành viên a vice lead's row puts the name and ` · Vice lead` on their own line above the schedule summary and the level select, so the schedule keeps at least 100px at 320px; unmarked rows keep the three-part row. In the member detail only the leader sees a 44px `Đặt làm vice lead` / `Thôi vice lead` button under the level row (none on the leader's own detail or for a vice lead); it applies at once with no confirm.
- **A value with its unit never wraps (2026-12-29).** A dose such as `2x30s`, a count with its unit or a time with its label stays on one line (`white-space: nowrap`, `flex-shrink: 0`); the label beside it gives way. On the challenge page each exercise row puts the section (`Sức mạnh chính`) under the name and the dose on the right (`.challenge-ex`, `.challenge-ex-name`, `.challenge-ex-section`, `.challenge-ex-dose`).
- **Challenge edit, delete and cancel (2026-12-29).** `Sửa challenge`, `Xóa challenge` and `Hủy challenge` (danger tone) sit in one row under the challenge header, only for the leader and the vice lead and only when the state allows. The edit form is a card named `Sửa challenge` with `Lưu thay đổi` and `Hủy`; a running challenge shows only name, description and reward. The two confirm dialogs keep the safe button named `Thôi`. A cancelled challenge shows the pill `Đã hủy` beside the type pill (one row, never stacked below it; for a commit participant the status pill reads `Đã hủy`), the line `Dữ liệu được giữ lại, không ai bị phạt.`, and no join, check-in, `Rời challenge`, after-photo picker or penalty text.
- **Challenge polish (2026-12-29).** Two dates in a form row (`.date-row`) stack when a field would be under 158px (`flex: 1 1 158px`). A count with its unit (`n thành viên`) never wraps; the group cover bar wraps its items instead. A long challenge name or group heading wraps anywhere (`overflow-wrap: anywhere`) at 320px. A consistency target above the days shows `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).` under `Mục tiêu (số ngày)` (class `err`) and disables the save button. The commit type is named `Cam kết (ảnh trước/sau)` in both forms. `Rời challenge` asks first with the confirm dialog `Rời challenge này?` (`Thôi` safe, `Xác nhận rời`); an error stays in the dialog.

## 6. Verification

- `swift scripts/ui_audit.swift demo/index.html <out>`: overflow, WCAG AA contrast, JS errors, blank screens at 320–1280px, light and dark.
- Size probe (run during the rewrite): no visible text under 11px and no tappable element under 44px (reactions 40px) on every tab, including leader screens.
- **Photo view `Tải về` (2026-12-31).** The enlarged view `Ảnh phóng to` of an album or session photo shows, under the caption, the small line `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.`, then a full-width normal `Tải về` button (48px, never the danger colour), then the footer `Đóng` | `Xóa ảnh`. While saving it reads `Đang tải…` and is disabled; a failure shows an `err` line with role alert and the view stays open. In the delete-confirm state the line and the button are hidden. The group cover view and challenge photos have no `Tải về`.
- **Write buttons send once (2026-12-31).** A button, form or picker that writes goes through `useOnceMutation` (`apps/web/src/shared/useOnceMutation.ts`), never `useMutation`: a quick second tap sends nothing more, a different choice (another exercise, another post, another answer, a return to an earlier choice) is still sent, and the next tap works after a success or a failure. Keep `disabled={x.isPending}` for the look; it is not the guard. `npm run check:mutations` fails the check otherwise.
