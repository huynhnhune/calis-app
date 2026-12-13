## Why

Giao bài was rebuilt in 0.5.0, 0.5.1 and on 2026-12-09/10 (one editor, drafts kept across days and screens, no silent overwrites, deleting from the editor), but `workout-assignment` has not changed since 2026-11-28: these rules live only in `docs/ui-spec.md` §5, so no scenario guards them. While reviewing the specs two notification gaps also surfaced: the "changed" wording promises more than the code does when some of the days are new, and the spec does not say whether deleting a workout notifies anyone.

## What Changes

- `workout-assignment` gets the editor's behaviour as requirements and scenarios. All of it already exists in the code and in `assign.test.tsx`:
  - the editor opens only when the leader starts or picks a workout; looking at a day opens nothing;
  - a new workout starts from the target's last one and says where it came from;
  - a target that already has a workout on the chosen day opens it for editing instead of being written over;
  - saving an edit replaces the workout for that target and day, and giving it to another target keeps the original;
  - picking several days at once adds only days without a workout, and a day that has one is replaced only when picked and is named before saving;
  - unsaved work is kept across days, tabs and screens until the page reloads, and is never dropped without asking;
  - deleting happens only in the editor of an assigned workout, after confirming.
- `notifications`: one assigning action says "changed" only when every one of its days already had the member's workout. Deleting a workout sends no notification: members hear about a personal workout when it is assigned or changed, not when it is removed, to keep notifications few (decided by the user on 2026-12-11). This is what the code does today.
- `docs/ui-spec.md` keeps the labels and layout of Giao bài and links to `workout-assignment` for the behaviour. The rule is cut down from a single 507-word bullet.

No behaviour changes: the code already does everything described here.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workout-assignment`: adds requirements for the editor: opening, starting point, editing instead of overwriting, deliberate replacing, keeping unsaved work, deleting.
- `notifications`: in "Event notifications", the "changed" notice applies only when every day was replaced, and deleting a workout sends nothing.

## Impact

- Tests only: `apps/web/src/features/assignments/assign.test.tsx` and `supabase/tests/workouts.test.ts` are linked to the new requirements; `supabase/tests/challenges-notifications.test.ts` gets the two new notification scenarios.
- `docs/ui-spec.md`, `knowledge/product/overview.md`, `knowledge/log.md`, `docs/lessons-learned.md` ("Still to apply").
- No migration, no change to `send-push`, the Giao bài screen or the notification settings text.
