## Why

The group's workout on 2026-12-31 used chin-ups, kettlebell swings (or squat jumps instead) and sit-ups, and the exercise list has none of them, so the leader had to pick Pull-up and Squat and add a note. Asked "Bạn có muốn tôi thêm Chin-up, Kettlebell swing, Squat jump và Sit-up vào danh sách bài tập, thành một thay đổi riêng sau nút \"Tải về\" không?", the stakeholder answered (2026-12-31): "có, thêm 4 bài đó vào danh sách bài tập cùng lúc nút \"tải về\" đưa build lên test flight 1 lần" (yes, add those 4 exercises to the list, and ship them with the "Tải về" button in one TestFlight build).

## What Changes

- Four exercises join the shared list `public.exercises` (seeded in `20261128000400_workouts.sql:9-16`), each counted in repetitions (`rep`): `Chin-up`, `Kettlebell swing`, `Squat jump`, `Sit-up`.
- `Kettlebell swing` records no weight, like every other exercise.
- They appear wherever the list is used, sorted by name as both APIs read it (`order by name`): the workout editor, the library's lessons and combos, and the challenge forms.
- Workouts, lessons, combos, challenges and logs that already use `Pull-up` or `Squat` stay as they are.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `workout-library`: new requirement "Chin-up, Kettlebell swing, Squat jump and Sit-up are in the exercise list".

## Impact

- Database: a new migration inserts the four rows (ids chosen in the design). Web and the installed iPhone app read the table, so the list changes for everyone once the migration runs in production, without a new build. The stakeholder asked to release it together with `photo-download` in one iPhone build (build 4).
- Trial mode: it runs the same migrations in PGlite, so it gets the four too.
- Prototype: its own exercise list (`prototype/index.html` around line 726) gets the same four, then demo, Chakra build and visual parity, per `CLAUDE.md`.
- No UI code change is expected.

## Out of scope

- Any other exercise, renaming an existing one, or changing a unit.
- Weights or loads (for `Kettlebell swing` or any exercise).
- Letting the leader or vice lead add their own exercises.
- Changing workouts, logs, lessons or challenges that already use `Pull-up` or `Squat`.

## Open questions

- none
