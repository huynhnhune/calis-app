# FB-3 · APNs delivery in send-push
Dev: dev-2 · QE: qe-1 · Wave: 1 · Lane: [db] (`supabase/functions/`) · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: FB-1

## Goal
Send a queued notification to an APNs device through the same `send-push` function, with the same text as Web Push, and remove a device APNs says is gone.

## Scenarios (test names, exact)
- `Same text on iOS as on the web` (specs/notifications/spec.md) · new — `supabase/tests/apns.test.ts`
- `Web and iOS devices both receive` (specs/notifications/spec.md) · new — `supabase/tests/send-push.test.ts`
- `Uninstalled iOS app is removed` (specs/notifications/spec.md) · new — `supabase/tests/send-push.test.ts`
- `Web hint leaves the web device on` (specs/notifications/spec.md) · new — `supabase/tests/send-push.test.ts`
- Existing tests in `send-push.test.ts` must stay green after the `sub()` change.

## Contract (copied from design.md)
**`supabase/functions/send-push/apns.ts`** (new, no imports):
```ts
export type ApnsEnvironment = 'sandbox' | 'production';
export const APNS_HOST: Record<ApnsEnvironment, string> = {
  sandbox: 'https://api.sandbox.push.apple.com', production: 'https://api.push.apple.com' };
/** iat for the provider token: the start of the current 30-minute window. */
export function tokenIssuedAt(nowSec: number): number;            // Math.floor(nowSec / 1800) * 1800
/** ES256 JWT: header {alg:'ES256',kid:keyId}, claims {iss:teamId, iat:tokenIssuedAt(nowSec)}, base64url, P1363 signature. */
export async function apnsJwt(p8: string, keyId: string, teamId: string, nowSec: number): Promise<string>;
export interface ApnsMessage { title: string; body: string; url: string }
export interface ApnsOptions { jwt: string; bundleId: string; nowSec: number }
export function apnsRequest(token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions):
  { url: string; init: { method: 'POST'; headers: Record<string, string>; body: string } };
/** Throws Object.assign(new Error(reason), { statusCode, reason }) unless APNs answers 200. */
export async function sendApns(fetchFn: typeof fetch, token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions): Promise<void>;
```
- `apnsJwt`: strip the PEM armour and whitespace from `p8`, decode base64, then `crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])` and `crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(header.claims))`. Both parts base64url, joined by `.`; the signature is appended base64url (Web Crypto returns the P1363 form).
- `apnsRequest`: url `${APNS_HOST[env]}/3/device/${token}`; headers `authorization: bearer <jwt>`, `apns-topic: <bundleId>`, `apns-push-type: alert`, `apns-priority: 10`, `apns-expiration: String(o.nowSec + 6 * 3600)`; body `JSON.stringify({ aps: { alert: { title, body }, sound: 'default' }, url })`.
- `sendApns`: on a non-200 answer, `reason` = `(await res.json().catch(() => ({}))).reason ?? String(res.status)`; throw `Object.assign(new Error(reason), { statusCode: res.status, reason })`.

**`deliver.ts`:**
- `Subscription` becomes `{ id: string; endpoint: string; kind: 'web' | 'apns'; p256dh: string | null; auth: string | null; apns_environment: 'sandbox' | 'production' | null }`.
- `gone(e)` is true for `statusCode` 404 or 410, or `statusCode === 400 && reason === 'BadDeviceToken'`.
- `deliver` itself is unchanged: it still passes `JSON.stringify(messageFor(n))` to `send`.
- Any other failure (for example `DeviceTokenNotForTopic`) counts as `failed` and keeps the row.

**`index.ts`:**
- Select `id, endpoint, p256dh, auth, kind, apns_environment`.
- `send(s, message)`: `kind === 'apns'` → `sendApns(fetch, s.endpoint, s.apns_environment!, JSON.parse(message), { jwt: await providerToken(), bundleId, nowSec })`. Otherwise today's `webpush.sendNotification` with `s.p256dh!` and `s.auth!`.
- `providerToken()`: read row 1 of `apns_provider_token`. If its `issued_at` equals `tokenIssuedAt(now)`, return its `jwt`. Otherwise sign a new one with `apnsJwt` and `upsert({ id: 1, issued_at, jwt })`. It is called lazily, at most once per run.
- New env: `APNS_KEY_P8` (the `.p8` file's text), `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` (`vn.calislvt.app`). If any is missing, every APNs send throws `APNs is not configured` and counts as failed; Web Push is unaffected.
- Payload text is `messageFor(kind)`'s title, body and url, so the text equals Web Push by construction.

## Files
Create: `supabase/functions/send-push/apns.ts`, `supabase/tests/apns.test.ts` · Edit: `supabase/functions/send-push/deliver.ts`, `supabase/functions/send-push/index.ts`, `supabase/tests/send-push.test.ts` · Touch nothing else.
Note: the table `apns_provider_token` and the columns `kind`, `apns_environment` come from FB-2's migration, which is not merged yet. Do not write a migration and do not run the function against a database; `index.ts` is checked only by the type check and by review. `deno` is not installed.

## Pattern to follow
- `supabase/functions/send-push/deliver.ts`: pure module, no imports, same style for `apns.ts`.
- `supabase/tests/send-push.test.ts`: the `deliver(...)` call shape, the `sub()` helper, the `send`/`remove` fakes. Imitate its existing tests for the three new ones.
- Current `index.ts`: how `webpush` is called and how the Supabase client reads `push_subscriptions`.

## Test setup
- `supabase/tests/apns.test.ts`: no mocks. Header `// spec: notifications (Delivery to the iOS app) — change ios-app-testflight`. Generate a P-256 key with `crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])`, export it as PKCS#8 and wrap it as PEM (`-----BEGIN PRIVATE KEY-----` … base64 in 64-char lines … `-----END PRIVATE KEY-----`).
  - `Same text on iOS as on the web`: `apnsRequest(token, 'production', messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa' } }), o)` (import `messageFor` from `../functions/send-push/deliver`): the parsed body's `aps.alert.title` is `Buổi tập chung bị hủy`, `aps.alert.body` contains `Trời mưa`, `url` is `/#schedule`; the url host is `api.push.apple.com`; headers `apns-topic` equals `o.bundleId`, `apns-push-type` is `alert`, `authorization` starts with `bearer `. Same test also checks: `sandbox` → `api.sandbox.push.apple.com`; `apnsJwt` verifies against the public key (`crypto.subtle.verify`) and its claims have `iat = tokenIssuedAt(now)` and `iss` = team id, header `alg ES256` and `kid`; two calls 100 s apart in the same window have the same `iat`; `sendApns` with a fake `fetch` answering 410 `{"reason":"Unregistered"}` throws with `statusCode` 410 and `reason` `Unregistered`.
- `supabase/tests/send-push.test.ts`: add to the header comment the line `//   Delivery to the iOS app (change ios-app-testflight): "Web and iOS devices both receive", "Uninstalled iOS app is removed", "Web hint leaves the web device on".` The `sub()` helper gets `kind: 'web', apns_environment: null`; add `apnsSub(id)` returning `{ id, endpoint: 'ab'.repeat(32), kind: 'apns', p256dh: null, auth: null, apns_environment: 'sandbox' }`.
  - `Web and iOS devices both receive`: the reminder for Becky with `[sub('w'), apnsSub('a')]` → `send` called twice, once per sub.
  - `Uninstalled iOS app is removed`: `send` throws `{ statusCode: 410, reason: 'Unregistered' }` for the APNs sub → it is removed and the web sub is still sent; `{ statusCode: 400, reason: 'BadDeviceToken' }` → removed; `{ statusCode: 400, reason: 'DeviceTokenNotForTopic' }` → not removed, `failed` is 1.
  - `Web hint leaves the web device on`: `deliver` a poke for Leo with `[sub('w'), apnsSub('a')]` → `send` called once for each, `remove` not called.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-3): APNs delivery tests`
2. Implement `apns.ts`, `deliver.ts`, `index.ts` until green; run the type check. Commit: `feat(FB-3): send APNs notifications from send-push`

## Commands
Test: `npm test -w @calis/db -- tests/apns.test.ts tests/send-push.test.ts` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/db -- tests/apns.test.ts tests/send-push.test.ts` is green; the four scenario names appear exactly as test names; headers present.
- [ ] `apns.ts` has no `import` line (`grep -n "^import" supabase/functions/send-push/apns.ts` prints nothing).
- [ ] `gone()` is true for 404, 410 and 400+`BadDeviceToken`, false for 400+`DeviceTokenNotForTopic` and for 500 (read the code and the test).
- [ ] The request headers are exactly `authorization`, `apns-topic`, `apns-push-type`, `apns-priority`, `apns-expiration` with the contract's values (read `apns.ts`).
- [ ] `index.ts` selects `id, endpoint, p256dh, auth, kind, apns_environment`, caches the JWT through `apns_provider_token` and throws `APNs is not configured` when an env value is missing (read the code).
- [ ] `git diff --stat` lists only the five files under Files.
- [ ] No migration, no `.env`, no key material in the diff (`git diff | grep -i "BEGIN PRIVATE KEY"` shows only the test's generated-key wrapper strings, no real key).

## Rules that apply
- Text of an iOS notification comes from `messageFor`; do not re-write any string.
- A configuration error must never delete devices (design Decision 8).
- Manual checks: M1 and M2 (APNs reachable from the Edge Runtime) are stakeholder-gated and not part of this FB; M9 (uninstalled app) is run at integration on a real iPhone.
