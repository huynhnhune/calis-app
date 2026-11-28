## Why

Reminders, pokes and cancellations are queued in the database, but no device can subscribe yet and the sender may deliver a row twice if two runs overlap.

## What Changes

- Profile tab: a "Thông báo" row to turn notifications on or off, with an explanation when the iPhone app is not on the Home Screen or permission was refused.
- `unsubscribe_push(endpoint)`; `claim_notifications(limit)` (server only) marks and returns unsent rows atomically.
- `send-push` uses the claim, a tested `deliver` module for message text and expired subscriptions.
- pg_cron runs `send-push` every minute (Supabase-only migration); README documents VAPID setup.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `notifications`: turning notifications on and off, delivery once with Vietnamese text, removal of gone subscriptions.

## Impact

- Migration `push_delivery`, Supabase-only migration for the schedule, `supabase/functions/send-push/deliver.ts`, web `shared/push.ts`, `features/profile/NotificationSettings.tsx`, `VITE_VAPID_PUBLIC_KEY`.
- Knowledge: [/decisions/web-push.md](../../../knowledge/decisions/web-push.md).
