## Why

The stakeholder (2026-12-29): "sửa các lỗi nhỏ còn lại đi" (fix the small faults that are left). On a question card the same day he approved the readings below, item by item, and decided that two challenges may keep the same name ("Vẫn cho phép"). About the target rule: "Challenge đã có sẵn không bị thay đổi" (existing challenges are not changed).

## What Changes

1. **Behaviour.** A consistency challenge's target (`Mục tiêu (số ngày)`) may not be larger than its number of days, start and end included, on create and on edit; equal is allowed. In the form the save button cannot be tapped and the line `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).` says why. The database refuses with `Mục tiêu không được lớn hơn số ngày của challenge.` On edit the rule applies only when the type, the target, the start or the end changes, so an older challenge with a larger target stays as it is and its name, description and reward can still be edited.
2. **Looks.** At 320 px the date fields of the create and edit forms show the whole year, and `10 thành viên` in the group header does not break inside a word.
3. **Looks.** A very long name without spaces wraps on the challenge page and in the list; the screen never scrolls sideways.
4. **Text.** The type name `Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)` becomes `Cam kết (ảnh trước/sau)` in the create and edit forms, and fits from 320 px.
5. **Behaviour.** `Rời challenge` asks first: a dialog `Rời challenge này?` with the body `Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.` and the buttons `Thôi` and `Xác nhận rời`, like the cancel and delete dialogs. A double tap sends one request; an error stays in the dialog.

The body sentence follows the database: `leave_challenge` only sets `left_at` (`20261128002600_edit_challenge.sql:158-167`); entries and check-ins stay; the ranking leaves out members with `left_at` set; `join_challenge` clears `left_at` on rejoin (`:155`), and the spec "Rejoining keeps earlier check-ins" already holds.

Items 2 and 3 are looks only and get no scenario. They are checked at 320, 375 and 1280 px in light and dark, and the TL may add an e2e layout check (no horizontal overflow, the year visible), as `library-form-fixes` did.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `challenges`: new requirements for the consistency target within the days, the commit type name and the leave confirmation; MODIFIED "Grid on commit and consistency challenges" because its scenario "Leaving a consistency challenge hides the grid" now confirms in the dialog.

## Impact

- Database (new migration): `create_challenge` and `update_challenge` refuse a consistency target above `end_day - start_day + 1`; `update_challenge` checks it only when `type`, `target`, `start_day` or `end_day` is among the changed fields (today its target check runs on `type` or `target` only, `20261128002600_edit_challenge.sql:93`). The new message is mapped in `shared/labels.ts`.
- Web: `Challenges.tsx` (create form, `Rời challenge`, list and page wrapping), `ChallengeEditForm.tsx` (type name, target line, date width), `GroupScreen.tsx` (header count), `ConfirmDialog` reused.
- Tests that change: `checkin-grid.test.tsx:256` (taps `Rời challenge` and expects the leave at once) and every e2e journey that leaves a challenge must confirm in the dialog; `e2e/challenge-edit.spec.ts:44` only checks the button and stays. No test names the old type text.
- Prototype: a `[proto]` FB. Its type names differ from the app (`Cam kết (tỉ lệ tham gia, ảnh trước/sau)`, `prototype/index.html:1347,1444`) and become `Cam kết (ảnh trước/sau)`; its `Rời challenge` (`:1517`) gains the dialog. No seed change.
- Knowledge: decision [/decisions/challenge-polish.md](../../../knowledge/decisions/challenge-polish.md) (stable), log line.

## Out of scope

- Anything not listed above.
- Changing existing challenges' targets or data ("Challenge đã có sẵn không bị thay đổi").
- Unique challenge names: two challenges may share a name ("Vẫn cho phép").
- Leaving a commit challenge (still not allowed), and the leave rules themselves.
- An Apple build, production migrations, deploy.

## Open questions

none
