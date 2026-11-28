## Context

`subscribe_push`, `enqueue`, `notification_queue` and a first `send-push` function exist from the baseline. `public/sw.js` already shows push messages.

## Decisions

- **Claim before sending.** `claim_notifications(p_limit)` runs `update … set sent_at = now() where id in (select … for update skip locked) returning …`. Execution is revoked from clients; the Edge Function calls it with the service role. A failed send is not retried: a missed reminder is better than a duplicate.
- **Pure delivery module.** `deliver.ts` takes the claimed rows, a `subscriptionsOf(user)` lookup, a `send(sub, message)` function and a `remove(sub)` function. It has no imports, so Vitest in Node tests it and Deno runs it unchanged.
- **Browser adapter.** `shared/push.ts` exposes `pushState()` (`unsupported` | `install` | `denied` | `off` | `on`), `enablePush()` and `disablePush()`; screens get it through a module so component tests can mock it. `urlBase64ToBytes` converts the VAPID key and is unit-tested.
- **Schedule.** `cron.schedule('send-push', '* * * * *', net.http_post(...))` reads the project URL and service key from Vault secrets `project_url` and `service_role_key`, created once by hand (README).

## Risks / Trade-offs

- iOS may drop a subscription silently when the Home Screen app is removed; the next send gets 410 and the row is cleaned up.
