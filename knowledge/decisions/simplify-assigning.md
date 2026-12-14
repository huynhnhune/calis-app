---
type: "Decision"
title: "Making Giao bài easier to use"
description: "Which friction points of the assign editor to fix, and what the leader decided."
status: "stable"
tags: [assignments, ux]
---

# Making Giao bài easier to use

The stakeholder asked on 2026-12-14 to make Giao bài easier to use. Change `simplify-workout-assignment`; the BR was approved on 2026-12-14 and the design is in its `design.md`.

## Decided by the stakeholder (2026-12-14)
- The five fixes the PO proposed are approved ("Các BR ở trên bạn đề xuất tôi duyệt"):
  - the editor's close and copying over changed rows ask before dropping work;
  - each exercise row shows its units;
  - a wrong number is pointed at on its row;
  - a resting level reads `· nghỉ` in `Giao cho`.
- One workout for several levels in one action: not in this change. A separate change later.
- Exercise rows can be moved up and down: yes, in this change.
- After assigning, the editor closes as today. It does not open the next missing level and day.
- Tapping a day opens no editor; only `+` starts a new workout ("bấm cho ngày (T5 17) không mở giao diện giao bài, chỉ có bấm dấu + để giao bài").
- The `✓` cells and the day card's `Sửa` keep opening an existing workout for editing; only a new workout needs `+`.
- A new workout starts empty, so the leader picks it himself ("giao diện giao bài không chọn mặc định bài nào để anh Phi Lê tự chọn").
  - Why: a workout he had not chosen should not be filled in for him.
  - Cost: assigning the same workout again takes one copy, where the editor used to fill it in.
  - This reverses "a new workout starts from the target's last one" (0.5.0).
  - Copying is an explicit action and names its source; `Giao bài này` on a lesson still holds that lesson, because the leader chose it.
