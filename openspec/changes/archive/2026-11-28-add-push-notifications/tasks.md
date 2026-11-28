## 1. Database

- [x] 1.1 Failing tests for Delivered once and Turn notifications off, then migration `push_delivery` with `claim_notifications` (server only) and `unsubscribe_push`; `npm test -w @calis/db` passes

## 2. Sender

- [x] 2.1 Failing tests for Message text and Gone device, then `supabase/functions/send-push/deliver.ts`; `index.ts` uses the claim and `deliver`
- [x] 2.2 Supabase-only migration scheduling `send-push` every minute; README VAPID and Vault steps

## 3. Web

- [x] 3.1 Failing unit test for `urlBase64ToBytes`, then `shared/push.ts`; API methods `subscribePush`, `unsubscribePush`
- [x] 3.2 Failing component tests for Turn notifications on, off and iPhone app not on the Home Screen, then the Notifications row in the Profile tab

## 4. Integration

- [x] 4.1 `npm run check` is green
