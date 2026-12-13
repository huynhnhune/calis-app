## Why

A member who gets a personal workout for several days receives one push per day, all at once, and receives "vừa giao bài" again whenever the leader edits it, because editing re-creates the workout. The text names "Anh Phi Le" whatever the group's leader is called. Comments on a member's post reach nobody until they open Nhóm.

## What Changes

- One notification per assigning action for a personal workout, naming the leader and the days ("4 ngày từ T6 27/11"); editing a day that already had the member's workout says it was changed.
- A notification to the author of a feed post when someone else comments on it, with the commenter's name and the comment. Reactions stay silent.
- Notification settings text lists the new cases and no longer names Phi Le.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notifications`: event notifications for personal workouts (one per action, edits) and comments.

## Impact

- Migration `assignment_and_comment_notifications`: `assign_workout` queues the notification itself (the per-row trigger is dropped); a trigger on `comments`.
- `supabase/functions/send-push/deliver.ts` texts and links; `NotificationSettings.tsx`; prototype text.
