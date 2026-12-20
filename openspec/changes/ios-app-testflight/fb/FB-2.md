# FB-2 · APNs devices in the database
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: FB-1

## Goal
Add the migration that lets `push_subscriptions` hold APNs devices, the `subscribe_apns` function and the locked-down `apns_provider_token` table, with their tests.

## Scenarios (test names, exact)
Test file `supabase/tests/apns-devices.test.ts`:
- `Turn notifications on in the iOS app` (specs/notifications/spec.md) · new (database half; FB-7 owns the screen half, same name in its own file)
- `Turning off on iOS keeps the web device` (specs/notifications/spec.md) · new (database half; FB-7 owns the screen half)
- `Sign-out on iOS keeps the web device's notifications` (specs/notifications/spec.md) · new
- `Poke reaches the iOS app` (specs/notifications/spec.md) · new
- `Web-only member keeps web notifications` (specs/ios-app/spec.md) · new
- Support tests: `apns_provider_token` is unreadable as a member (`permission denied` or 0 rows).

## Contract (copied from design.md)
New migration `supabase/migrations/20261128002100_apns_devices.sql`:
```sql
-- Capability: notifications / Opt-in on the iOS app, Delivery to the iOS app (change ios-app-testflight).
alter table public.push_subscriptions
  add column kind text not null default 'web',
  add column apns_environment text,
  alter column p256dh drop not null,
  alter column auth drop not null,
  add constraint push_subscriptions_kind check (kind in ('web', 'apns')),
  add constraint push_subscriptions_shape check (
    (kind = 'web' and p256dh is not null and auth is not null and apns_environment is null)
    or (kind = 'apns' and p256dh is null and auth is null
        and apns_environment in ('sandbox', 'production') and endpoint ~ '^[0-9a-f]{64,200}$'));
comment on column public.push_subscriptions.endpoint is
  'Web Push endpoint URL, or the APNs device token (lowercase hex) when kind = apns.';

-- The APNs provider token (JWT), reused for one 30-minute window. Only the service role (send-push) reads and writes it.
create table public.apns_provider_token (
  id int primary key default 1 check (id = 1),
  issued_at bigint not null,
  jwt text not null
);
alter table public.apns_provider_token enable row level security;
revoke all on public.apns_provider_token from anon, authenticated;
```
Existing rows are `web` rows with both keys and pass the new checks. No index changes: `endpoint` stays `unique`.

`public.subscribe_apns(p_token text, p_environment text) returns void`. `language plpgsql security definer set search_path = public`; `revoke execute … from public, anon; grant execute … to authenticated`.
- `auth.uid()` is null → `raise exception 'sign in first' using errcode = '42501'`.
- `t := lower(trim(p_token))`; `t !~ '^[0-9a-f]{64,200}$'` or null → `'invalid device token'`, errcode `22023`.
- `p_environment` is null or not in (`sandbox`, `production`) → `'invalid apns environment'`, errcode `22023`.
- `insert into push_subscriptions (user_id, endpoint, kind, apns_environment) values (auth.uid(), t, 'apns', p_environment) on conflict (endpoint) do update set user_id = excluded.user_id, kind = 'apns', p256dh = null, auth = null, apns_environment = excluded.apns_environment`. An iPhone that another member signs in on moves to that member, as `subscribe_push` does.

Unchanged and reused: `unsubscribe_push(p_endpoint)` (the iOS client passes its token), `enqueue`, `claim_notifications`, `evening_reminders`, the triggers.

Row-level security: `push_subscriptions` unchanged (a member may select and delete their own rows, APNs ones included; nobody may insert or update directly; other members see none). `apns_provider_token`: RLS on, no policy.

## Files
Create: `supabase/migrations/20261128002100_apns_devices.sql`, `supabase/tests/apns-devices.test.ts` · Edit: none · Touch nothing else.
(Migrations are never edited: this is a new file. Check `ls supabase/migrations | tail -1` is `20261128002000_leader_handover.sql` before you pick the number.)

## Pattern to follow
- `supabase/migrations/20261128001200_push_delivery.sql`: how `subscribe_push` / `unsubscribe_push` are written (security definer, grants, errcodes).
- `supabase/migrations/20261128000100_membership.sql` `join_group`: how the input checks and `raise exception` read.
- `supabase/tests/challenges-notifications.test.ts`: its `setupGroup`, `queued` and `subscribe` helpers and how `poke` is called; copy them into the new file's setup.

## Test setup
Header: `// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications, Delivery to the iOS app, Hint against duplicate notifications on the iOS app); ios-app (Web app keeps working alongside the iOS app) — change ios-app-testflight`.
Use `setupGroup` and the members it gives (Leo, Becky, …) as `challenges-notifications.test.ts` does. A device token in tests is 64 lower-case hex characters (for example `'ab'.repeat(32)`).
- `Turn notifications on in the iOS app`: as Leo `subscribe_apns(upper-case token, 'production')` → one row, `kind 'apns'`, lower-case endpoint, `p256dh` and `auth` null, `apns_environment 'production'`; a poke to Leo is then queued. Errors: as anon → `sign in first`; `'xyz'` → `invalid device token`; `'beta'` as environment → `invalid apns environment`; the same token subscribed by Becky moves the row to Becky.
- `Turning off on iOS keeps the web device`: Becky has a web row (`subscribe_push`) and an APNs row; `unsubscribe_push(token)` as Becky → only the web row is left; a poke to Becky is still queued.
- `Sign-out on iOS keeps the web device's notifications`: Leo has web and APNs rows; `unsubscribe_push(apns token)` as Leo → the web row stays; Becky pokes Leo → one `poke` queued.
- `Poke reaches the iOS app`: Leo has only an APNs row; Becky pokes → one `poke` queued for Leo.
- `Web-only member keeps web notifications`: Becky `subscribe_push` only; Leo pokes Becky → one `poke` queued; her row stays `kind = 'web'`.
- Support: as a signed-in member, `select * from apns_provider_token` fails with `permission denied` or returns 0 rows.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-2): APNs devices tests`
2. Write the migration; run until green; run the type check. Commit: `feat(FB-2): APNs devices migration and subscribe_apns`

## Commands
Test: `npm test -w @calis/db -- tests/apns-devices.test.ts` · Type check: `npm run typecheck`
(After green, also run once: `npm test -w @calis/db -- tests/challenges-notifications.test.ts tests/send-push.test.ts` to see the old web rows still pass. If a timeout appears, rerun that file alone.)

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/db -- tests/apns-devices.test.ts` is green; every scenario name above appears exactly as a test name; header present.
- [ ] `git ls-files supabase/migrations | tail -1` is the new file, and no existing migration changed (`git diff --stat` lists only the two new files).
- [ ] An existing web row (`subscribe_push`) still inserts; a row with `kind = 'apns'` and non-null `p256dh` is rejected by `push_subscriptions_shape` (add this as a check in the test run or run it by hand in the test harness and report).
- [ ] `subscribe_apns` is not executable by `anon` (the anon call in the test fails with `sign in first` or permission denied, as the contract says).
- [ ] `apns_provider_token` is unreadable as `authenticated`.
- [ ] The two older files named under Commands still pass.

## Rules that apply
- Business rules live in the database. A migration is always a new file.
- R4 (design.md): this migration is additive; nothing is dropped or renamed.
- Manual checks: none owned. O5 (applying the migration to a Supabase project) is stakeholder-gated and not done in this FB.
