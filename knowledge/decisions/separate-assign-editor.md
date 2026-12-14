---
type: "Decision"
title: "The Giao bài editor on its own screen, without row moves"
description: "The leader asked to move Bài mới and Sửa bài off the Giao bài screen and to remove the row move buttons; how the three open details were settled."
status: "stable"
tags: [assignments, ux]
---

# The Giao bài editor on its own screen, without row moves

Change `separate-assign-editor`. The stakeholder asked on 2026-12-14, after `simplify-workout-assignment` ([/decisions/simplify-assigning.md](/decisions/simplify-assigning.md)) was built. The BR was approved on 2026-12-14; the design is in the change's `design.md`.

## Asked by the stakeholder (2026-12-14)
- Remove the `↑` `↓` buttons on each exercise row: "tôi thấy nút này không cần thiết, bỏ đi".
  - This reverses "Exercise rows can be moved", approved earlier the same day.
  - The units beside each row's numbers stay.
- Move `Bài mới` and `Sửa bài` to a screen of their own: "Tôi nghĩ là "Bài mới", "Sửa bài" nên đi vào trong, tách khỏi sceen này, khi nào ấn "Giao bài" sẽ back ra màn giao bài. Như vậy khi bấm vào T6 18, sẽ k thấy "Bài mới", "Sửa bài"."
  - Why: tapping a day should show only that day's workouts, never an editor underneath.
  - Cost: the leader can no longer look at other days while writing a workout.
  - Assigning, saving and deleting go back to Giao bài.

## Answered (2026-12-14)
1. Leaving the editor through the bottom tabs with unsaved work keeps it, until the page reloads; coming back to Giao bài shows the editor again. Nothing is asked on a tab change.
2. The back control returns to where the editor was opened from: the Giao bài day looked at, the lesson list in Thư viện, or the member's profile in Thành viên. Assigning, saving and deleting always return to Giao bài, on the workout's day.
3. `Hủy` goes; only the back control at the top stays ("say it once per screen"). The stakeholder was not asked; this is the PO's recommendation, taken by the SA.

## Follow-ups in the design
- The row move helpers `canMoveRow` and `moveRow` are deleted from `packages/domain`: the feature is gone and they had no other user.
