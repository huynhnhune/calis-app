## Why

The stakeholder looked at Giao bài on 2026-12-14, after `simplify-workout-assignment` was built, and asked for two things:

1. About the `↑` and `↓` buttons on each exercise row of the editor: "tôi thấy nút này không cần thiết, bỏ đi" ("I find these buttons unnecessary, remove them"). He approved moving rows earlier the same day; this reverses that part.
2. About the editor panels: "Tôi nghĩ là "Bài mới", "Sửa bài" nên đi vào trong, tách khỏi sceen này, khi nào ấn "Giao bài" sẽ back ra màn giao bài. Như vậy khi bấm vào T6 18, sẽ k thấy "Bài mới", "Sửa bài"." ("I think 'Bài mới' and 'Sửa bài' should go inside, separate from this screen; pressing 'Giao bài' goes back to the Giao bài screen. Then tapping T6 18 shows no 'Bài mới' or 'Sửa bài'.")

His screenshots show: the `↑` `↓` controls on each row; the `Bài mới` editor open below the seven-day plan; the `Sửa bài` editor open under the day card `T4, 16/12`; and the plan grid with its `✓`, `+` and `–` cells.

Today the editor opens inside the Giao bài screen, below the plan and the day card, and stays there while the leader taps other days (requirement "Unsaved work is kept"). So after opening one workout, every day he taps still shows an editor underneath, which is what the screenshots show.

## What Changes

- **Rows no longer move.** The `↑` `↓` buttons go. Each row keeps its exercise select, its `×`, and its numbers with their words (`hiệp` and `rep` or `giây`, or `vòng`). Rows stay in the order they were added or copied.
- **The editor is a screen of its own.** Every way in opens it in place of Giao bài, not below the plan:
  - a plan cell (`✓` or `+`);
  - `Sửa` on a workout of the day;
  - the day's select `+ Giao bài cho…`;
  - `Giao bài này` on a lesson in Thư viện;
  - `Giao bài riêng` on a member's profile.

  While it is open, the plan, the day card and the tabs Giao bài · Thư viện · Thành viên are not shown. The Giao bài screen never shows an editor.
- **Assigning goes back to Giao bài.** `Giao bài`, `Giao bài cho n ngày`, `Lưu thay đổi` and a confirmed `Xóa bài` go back to the Giao bài screen, whatever way the editor was opened.
  - It shows the workout's first day and says what was done (`Đã giao bài cho …`, `Đã lưu bài của …`, `Đã xóa bài.`).
  - This is the day the app already moves to after assigning, when that day is in the plan's seven days. Otherwise it stays on the day the leader was looking at.
  - If assigning fails, the editor stays open with the work and the reason, as today.
- **Going back.** The editor screen has a back control that returns to where the editor was opened from, without assigning. With unsaved work it asks first, with the existing question (`Bỏ bài đang soạn?` / `Bỏ thay đổi?`, `Tiếp tục soạn` / `Tiếp tục sửa`). With no changes it does not ask.
- **Unsaved work when leaving for another screen** (pending open question 1). If the leader leaves the editor through the bottom tabs, the workout stays with its unsaved changes until the page reloads, and coming back to Giao bài shows the editor again. This keeps the rule "Unsaved work is kept", approved earlier today, as far as a separate screen allows.

### Approved scenarios that change

- **Removed with the requirement "Exercise rows can be moved":** "Moving a row up", "The ends of the list", "A moved row is an unsaved change". Reason: the stakeholder's words in point 1.
- **Removed with the requirement "Dropping unsaved work asks first":** "Changes not saved", "A new workout not assigned", "A lesson from the library", "The same member again", "No changes".
  - While the editor screen is open, no plan cell, day, lesson or member can be tapped, so no other workout can be opened over unsaved work.
  - The question itself moves to the back control (requirement "Closing or copying over unsaved work asks first").
- **"Each workout of the day can be edited" becomes "Each workout of the day opens for editing"**, without "Another workout is being written" and "The workout already open". The day card and the editor are no longer on screen together. Its other four scenarios stay; "A level's workout" now opens the editor screen.
- **"Unsaved work is kept" becomes "Unsaved work survives another screen"**, without "Another day": the leader cannot look at another day from the editor screen.
  - OpenSpec does not let a modified requirement drop a scenario, so these two are removed and added again under new names.
- **Reworded for the editor screen:**
  - "Tapping a day in the plan" now uses the stakeholder's own example, T6 18, and says no `Bài mới` or `Sửa bài` is on the screen.
  - "Another screen" and "A link from Lịch" now come back to the editor screen.
  - "Closing a new workout not assigned", "Closing changes not saved" and "Closing an untouched workout" keep their names; closing now means going back from the editor screen.
  - "Deleting asks first" ends back on Giao bài.
- **New:**
  - "The editor is a screen of its own", with one scenario per way in.
  - "Assigning goes back to Giao bài".
  - "Going back from the editor".
  - "The day looked at stays" and "Reloading drops the workout" (both already approved rules, now with their own scenarios).
- **Unchanged:** every other approved scenario, including the units in each row ("Each exercise row says what its numbers mean"), "A new workout starts empty", resting targets, replacing deliberately, editing instead of writing over, copying over unsaved work, and deleting.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workout-assignment`:
  - Added: "The editor is a screen of its own", "Assigning goes back to Giao bài", "Going back from the editor", "Unsaved work survives another screen", "Each workout of the day opens for editing".
  - Modified: "The editor opens only for a chosen workout", "Deleting a workout", "Closing or copying over unsaved work asks first".
  - Removed: "Exercise rows can be moved", "Dropping unsaved work asks first", "Unsaved work is kept" and "Each workout of the day can be edited" (the last two replaced by the new names above).

## Impact

- `apps/web/src/features/assignments/AssignScreen.tsx` (the editor leaves the Giao bài panel), `LibraryPanel.tsx` and `MembersPanel.tsx` (where the back control returns to). Tests: `assign.test.tsx`, `library.test.tsx`, `members.test.tsx`.
  - Tests for the removed scenarios are deleted or rewritten as going-back tests.
  - Tests that tap a day while an editor is open change.
- `packages/domain` move helpers (`canMoveRow`, `moveRow`) lose their only user. The SA decides whether they go.
- `apps/web/e2e/` journeys that assign: they now land back on Giao bài.
- `prototype/index.html`, then the demo and Chakra builds and the visual parity run (CLAUDE.md, Prototype).
- `docs/ui-spec.md` §5, for the TL at close:
  - the Rows line loses `↑` `↓` (`Chuyển dòng n lên` / `xuống`);
  - "Ways in" and "Editor" describe the editor screen and its back control;
  - `Hủy` follows open question 3.
- `knowledge/product/overview.md`, `knowledge/log.md`, `knowledge/decisions/separate-assign-editor.md`.
- No database, API, notification or migration change.

## Out of scope

- Any other way to reorder rows (drag and drop, for example). The stakeholder asked only to remove the buttons.
- The editor's content and rules: targets, days and quick picks, copying, the units in each row, a wrong number, deleting, the reasons under the disabled button.
- The plan grid, its cells and hint, and the day card's contents.
- The lesson editor in Thư viện and the member profile in Thành viên, apart from where the back control returns to.
- Giving one workout to several levels in one action (stakeholder, 2026-12-14: a later change).
- Keeping a workout being written across a page reload.
- What members see, and notifications.

## Open questions

1. **Leaving the editor through the bottom tabs with unsaved work** (for example to Lịch). Options:
   - Keep it, and show the editor again on coming back to Giao bài, until the page reloads. This keeps "Unsaved work is kept" (approved 2026-12-08 and today) and never loses work. **Recommended; the spec assumes it.**
   - Ask first, as the back control does. Then nothing is ever kept, and "Unsaved work is kept" is removed.
2. **Where the back control returns to when the editor came from Thư viện (`Giao bài này`) or Thành viên (`Giao bài riêng`).** Options:
   - Back to where it came from: the lesson list or the member's profile. **Recommended; the spec assumes it.**
   - Always back to the Giao bài screen, as assigning does.
3. **`Hủy` at the bottom of the editor**, now that the screen has a back control at the top. Options:
   - Keep only the back control, so the same action is offered once ("say it once per screen", `docs/ui-spec.md` §5). **Recommended.**
   - Keep both, working the same way.

   This only changes labels and layout; the scenarios say "goes back" either way.
