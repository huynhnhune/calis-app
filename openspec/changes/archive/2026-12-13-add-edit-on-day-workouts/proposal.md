## Why

On Giao bài, each workout on the day card shows who it is for, its exercises and progress, but nothing on it opens it. To fix a workout assigned by mistake, or to change one, Phi Le has to know that its ✓ cell (levels only) or its entry marked `· đã có bài` in `+ Giao bài cho…` opens it. A personal workout can only be opened from that select. The leader looks for "edit" on the workout itself. `Sửa` and `Xóa` were taken off the day card on 2026-12-10 to keep the card to the day's workouts. This change brings back `Sửa` only, decided by the user on 2026-12-13.

## What Changes

- Each workout on the day card, a level's or a personal one, has a `Sửa` button. It opens that workout in the editor as `Sửa bài`, the same as its ✓ cell or its target in `+ Giao bài cho…` does.
- The editor behaves as it already does: dropping unsaved work asks first, tapping `Sửa` on the workout already open only brings it into view, saving replaces the workout for the same target and day, and a member is notified when their personal workout changes.
- Deleting stays in the editor. A workout assigned by mistake is removed with `Sửa`, `Xóa bài` and then `Xác nhận xóa`. The day card gets no `Xóa`.
- Looking at a day still opens nothing. The editor opens only when the leader taps `Sửa` or uses another way in.
- This reverses part of the 2026-12-10 decision: `Sửa` returns to the day card and `Xóa` does not.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workout-assignment`: "The editor opens only for a chosen workout" adds a workout's `Sửa` on the day card as a way in. A new requirement, "Each workout of the day can be edited", covers what `Sửa` opens and that deleting stays in the editor.

This change depends on `document-assigning-behaviour`, which adds the requirement modified here. Archive that change first.

## Impact

- `apps/web/src/features/assignments/AssignScreen.tsx`: one button on each row of the day card. No new state: it opens the editor the way the ✓ cell does.
- `apps/web/src/features/assignments/assign.test.tsx`: the test that checks the day card has no `Sửa` is reversed, and the new scenarios get tests. `apps/web/e2e/journeys.spec.ts`: the journey "leader edits a member's own workout" opens it with `Sửa`.
- `prototype/index.html`, then the demo and Chakra builds and the visual parity run, because the day card changes.
- `docs/ui-spec.md` §5 (the day card and the ways in), `knowledge/product/overview.md` and `knowledge/log.md`.
- No database, API, notification or migration change.
