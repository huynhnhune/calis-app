## Why

The stakeholder asked: "bây giờ áp dụng Agent orchestration để sửa tính năng giao bài cho dễ sử dụng" ("now use the agent team to fix Giao bài so it is easier to use"). They did not say which parts are hard. Reading the current spec (`workout-assignment`), `docs/ui-spec.md` §5, the editor in `apps/web/src/features/assignments/AssignScreen.tsx` and the prototype's Giao bài, these are the places where the leader, Phi Le, can lose work or has to guess. The stakeholder approved them on 2026-12-14 ("Các BR ở trên bạn đề xuất tôi duyệt"):

1. **`Hủy` drops a workout without asking.** Every other way of leaving unsaved work asks first (requirement "Dropping unsaved work asks first"), but the editor's own `Hủy` closes it at once, even a workout written for several days (`close()` in `AssignScreen.tsx`, `dclose` in the prototype).
2. **Copying writes over hand-made changes without asking.** Picking a lesson or an earlier workout in `Chép từ giáo án hoặc bài đã giao` replaces every row and the note, even after the leader changed sets or typed a note.
3. **A row does not say what its numbers mean.** Each exercise row is a select and two bare number boxes. Ten of the 24 exercises are timed, so the second box is seconds for them and reps for the rest, and nothing visible says which.
4. **A wrong number is not pointed at.** One general message appears under the form, and the leader has to search every row.
5. **`Giao cho` marks resting members but not resting levels.** The leader learns a level rests only after picking it.

In the same round the stakeholder answered the open questions and asked for three more things:

- **Rows in order.** "Yes" to moving exercise rows up and down. A row added later always lands last today, while lessons are ordered and skills come before fatigue (`knowledge/domain/workouts.md`).
- **A day tap opens nothing.** "bấm cho ngày (T5 17) không mở giao diện giao bài, chỉ có bấm dấu + để giao bài". In the code and the prototype, tapping a day in the plan (`pg-h`, `pgday`) only changes the day shown, and the test "opens no editor until the leader starts a workout, whichever day the leader looks at" checks it. So there is **no gap between spec and code** for the day itself. What the leader may have seen: a workout already being written stays open below the day card when he taps another day (requirement "Unsaved work is kept"), and a `✓` cell under a day opens that workout. The rule for the day tap is now a scenario of its own.
- **No default workout.** "giao diện giao bài không chọn mặc định bài nào để anh Phi Lê tự chọn". This reverses the approved requirement "A new workout starts from the last one" (0.5.0, documented 2026-12-13): a new workout now starts empty, and the leader copies a lesson or an earlier workout himself.

## What Changes

- Closing the editor with unsaved work asks first (`Bỏ bài đang soạn?` / `Bỏ thay đổi?`). Closing an untouched workout asks nothing.
- Copying a lesson or an earlier workout over rows or a note changed by hand asks first. Copying over untouched rows, or over an earlier copy, does not ask.
- Each exercise row shows the unit of each number: sets and reps, sets and seconds, or rounds for a combo.
- A wrong number is marked on its own row, and the reason under the button names that row's exercise.
- In `Giao cho`, a level with nobody training on the chosen day reads `· nghỉ`.
- Exercise rows move one place up or down. The first row cannot go up and the last cannot go down. The order shown is the order assigned, and a move counts as an unsaved change.
- Tapping a day in the plan shows that day and opens no editor (made explicit; the code already does this).
- **Revision:** a new workout starts empty, with no exercise and no note, from every way in (a `+` cell, `+ Giao bài cho…`, `Giao bài riêng`). It names a source only after the leader copies one. `Giao bài này` on a lesson still holds that lesson, because the leader chose it. An empty workout keeps its disabled button with `Chọn ít nhất một bài.` under it.

Approved scenarios that change: "A level's last workout", "A personal workout" and "Nothing to start from" are removed with the requirement "A new workout starts from the last one". They are replaced by "A new workout starts empty", whose scenarios are "A level's new workout starts empty", "A personal new workout starts empty", "Copying says where it came from", "A lesson chosen in the library" and "An empty workout cannot be assigned". Every other approved scenario stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workout-assignment`:
  - Modified: "Resting members do not receive workouts" (a resting level is marked) and "The editor opens only for a chosen workout" (the day tap).
  - Added: "A new workout starts empty", "Closing or copying over unsaved work asks first", "Each exercise row says what its numbers mean" and "Exercise rows can be moved".
  - Removed: "A new workout starts from the last one".

## Impact

- `apps/web/src/features/assignments/AssignScreen.tsx` and `assign.test.tsx` (web only). These tests are rewritten because the starting point changes:
  - "a '+' cell opens that group and day, filled with its last workout, and assigns it in one tap"
  - "a personal workout is for the person the leader picks, starting from their group's workout that day"
  - "'Giao bài riêng' starts from what the member's group does that day"
  - any other test that assigns without picking exercises
- `apps/web/e2e/` journeys that assign straight after opening a `+` cell, for the same reason.
- `prototype/index.html`, then the demo and Chakra builds and the visual parity run (CLAUDE.md, Prototype).
- `docs/ui-spec.md` §5, for the TL to update at close:
  - `Đang dùng …, sửa nếu cần.` appears only after a copy, not when a new workout opens.
  - The copy control's label, if the SA makes copying a separate action.
  - Words for the row units and the move controls.
  - `· nghỉ` on a level in `Giao cho`.
  - The plan hint `Bấm ô để giao hoặc sửa` still fits.
- `knowledge/product/overview.md`, `knowledge/log.md`.
- No database, API, notification or migration change.

## Out of scope

- Giving one workout to several levels or members in one action (stakeholder, 2026-12-14: a separate change later).
- Opening the next missing level and day after assigning (stakeholder, 2026-12-14: the editor keeps closing).
- Other parts of Giao bài stay as they are: the planning view, the day card, the `✓` cells and `Sửa` that open an existing workout, deleting, and keeping drafts across days, tabs and screens.
- The lesson library (`Thư viện`) and the members tab (`Thành viên`), including their own editors.
- Default sets and reps of a new row (3 × 10), and the list of exercises and combos.
- What members see and what notifications say.

## Open questions

1. "chỉ có bấm dấu + để giao bài": should the `✓` cells and the day card's `Sửa` keep opening an existing workout for editing? Options: keep them; they edit a workout that exists, and `Sửa` was approved on 2026-12-13 (recommended). Or let only `+` open the editor. This change assumes the first option.
