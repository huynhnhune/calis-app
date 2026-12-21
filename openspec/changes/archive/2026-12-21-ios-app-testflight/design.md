## Context

See `proposal.md` (Why, Gate 1 answers Q1–Q9) and the specs `specs/ios-app/spec.md` and `specs/notifications/spec.md`. The architecture choice is recorded in `knowledge/decisions/ios-shell.md`.

Current state that the design depends on:
- **Web client** `apps/web` (React 19, Vite 8, TanStack Query, supabase-js 2). Trial mode is a build-time switch: `vite.config.ts` replaces `src/shared/api/local/localApi` with `disabled.ts` unless `VITE_LOCAL_DB=1`. This design follows the same pattern for the iOS code.
- **Tabs** are hash routes read in `App.tsx` `useHash()`: `today` (Lịch), `schedule` (Tập chung), `group` (Nhóm), `me` (Tôi), `assign` (Giao bài); an empty hash means `today`.
- **Sign-in** (`supabaseApi.ts` `signInWithGoogle`) is the PKCE redirect flow; the session lives in browser local storage. `signOut` uses `scope: 'local'`. Web sign-out does not touch push (`useSignOut.ts`).
- **Web Push**: `push_subscriptions (id, user_id, endpoint unique not null, p256dh not null, auth not null, created_at)`, RLS select and delete for the owner only; writes go through `subscribe_push` / `unsubscribe_push` (security definer). `enqueue` queues while the member has any subscription. `send-push` (Deno) claims rows with `claim_notifications`, loops over the member's subscriptions in `deliver.ts` (pure, tested in Node) and removes a subscription on HTTP 404/410. `messageFor(kind).url` gives `/#schedule`, `/#today`, `/#group` or `/`.
- **Unsaved workout**: `shared/keptWork.ts` keeps it in memory per QueryClient (`WeakMap`), so a page reload drops it. `AssignScreen.tsx` restores it in the `AssignPanel` `useState` initialiser that reads `keptWork(qc)`; row keys come from a module counter `rowKey`.
- **Trial seed** `apps/web/src/shared/api/local/seed.ts` builds the sample group through the real RPCs (`bootstrap_group`, `create_invite`, `join_group`, …) plus admin inserts for history, against the `LocalDb` interface (`admin`, `as(userId, fn(tx))`, where `tx.query` is the only method used).
- `memberships_one_group`: one group per person (unique `user_id`).
- Capacitor 9.2 (checked with `npm pack`): iOS 16 minimum; Swift Package Manager template (`ios-spm-template`) with a SwiftUI `App.swift`, `CapacitorView.swift` (creates `CAPBridgeViewController()`), `AppDelegate.swift`, `SceneDelegate.swift`; files are explicit references in `project.pbxproj`. The push plugin returns the APNs token as upper-case hex and retains a tap event until a listener consumes it. On a WebContent crash the bridge calls `webView.reload()`.
- Xcode 27.3 is installed; there is no CocoaPods, Deno or psql on the Mac.

## Goals / Non-Goals

**Goals**
- One web code base serves both clients; every iOS-only branch is behind `isIosApp`, which is a constant `false` in the web build. The web bundle contains no Capacitor code, and CI proves it.
- Every scenario has an automated test at the lowest layer that can reach it. The rest are manual checks `M1`–`M14`, each giving its reason.
- The main technical risk (APNs over HTTP/2 from the Supabase Edge Runtime) is proven on day 1, before any APNs code is merged and before the Apple account exists (M1).

**Non-Goals**
- No SwiftUI screens; the only Swift is the bridge glue (about 70 lines).
- No change to the web's behaviour, Web Push, trial data or the prototype (no `[proto]` part: nothing a web or trial user sees changes).
- No CI build of the iOS app (needs signing); the simulator build is a local command.
- No App Store release, no Sign in with Apple, no in-app account deletion (proposal, Out of scope).

## Decisions

### 1. Capacitor 9 shell, not a hand-written WKWebView
Capacitor provides, maintained and tested: APNs registration and token, tap and foreground-banner handling, native key-value storage, and the reload after a WebContent crash. A plain `WKWebView` app would need all of that as custom Swift that Haiku devs write without tests. Cost: four npm packages (`@capacitor/core`, `ios`, `cli`, `push-notifications`, `preferences`) and Capacitor's update cadence. Capacitor 9's iOS 16 floor is below the agreed 16.4.

### 2. The shell bundles the web build; it does not load the website
`webDir` is `apps/web/dist-ios`, built with `VITE_IOS=1`. Rejected: `server.url` pointing at the live site. That gives instant updates, but Capacitor documents it for live reload only, it raises the guideline 4.2 risk ("a website in a wrapper"), it shows a blank screen offline, and it would expose the native bridge to whatever the site serves. Consequence: the iOS app runs the web code of its build for up to 90 days, so every migration during that time must keep the RPCs and columns that build calls (Risk R4).

### 3. iOS code is a build-time module, like trial mode
`apps/web/src/shared/ios/iosBridge.ts` is the only entry point web code imports. When `VITE_IOS !== '1'`, `vite.config.ts` aliases it to `src/shared/ios/disabled.ts`, in which `isIosApp = false` and the rest are inert. Rejected: a run-time check with `Capacitor.isNativePlatform()`, which would ship Capacitor in the web bundle and make "web unchanged" harder to prove. CI greps the web build for `capacitor`.

### 4. Google sign-in: `ASWebAuthenticationSession` with the PKCE flow
On iOS `signInWithGoogle` calls `signInWithOAuth({ provider: 'google', options: { redirectTo: 'calislvt://auth-callback', skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } })` and opens the returned URL in an `ASWebAuthenticationSession` (local Capacitor plugin `CalisNative.webAuth`, callback scheme `calislvt`). It then reads `code` from the callback URL and calls `exchangeCodeForSession(code)`. The code verifier sits in the same storage as the session (Decision 5).
- Same Google OAuth client, consent screen and Supabase provider as the web. The only console change is one redirect URL in Supabase (O6). The same Google `sub` reaches the same Supabase user, and email linking does not apply (`google-account-linking.md`).
- **Nonce:** not used by the OAuth code flow. PKCE binds the code to this app's verifier, and Supabase checks it. No "skip nonce check" setting is needed.
- **Consent screen:** must be "In production" (O7). In "Testing" only listed test users, the reviewer included, can sign in.
- Rejected: native Google Sign-In SDK with `signInWithIdToken`. It needs a new iOS OAuth client, a third-party Capacitor plugin or own Swift around GoogleSignIn, Supabase "Authorized Client IDs", and nonce handling or Supabase's "Skip nonce checks", which weakens replay protection. Also rejected: `@capacitor/browser` (SFSafariViewController), which shows an "Open in Calis LVT?" prompt and a sheet that does not close by itself.
- Cost: iOS shows its system alert "“Calis LVT” muốn dùng “supabase.co” để đăng nhập" before Google. `prefersEphemeralWebBrowserSession = false` lets Safari's Google cookie pick the account quickly.

### 5. The session and the push token live in native storage
On iOS, supabase-js gets `auth.storage = iosAuthStorage` (backed by `@capacitor/preferences`, i.e. UserDefaults) and `detectSessionInUrl: false`. WKWebView local storage can be cleared by iOS (storage pressure, WebKit's tracking-prevention caps). The scenario "Installed build still opens after seven days" must not depend on it. The APNs token this iPhone registered goes into the same store under `calis.apnsToken`, so sign-out can always remove it from the server.

### 6. Unsaved workout across a WebView reload: session storage, iOS only
iOS can end the WebContent process of a backgrounded app; Capacitor then reloads the page, and the in-memory `keptWork` is lost. On iOS, `keepWork` also writes the entry to `sessionStorage['calis.keptWork']`, and `keptWork(qc)` restores it when the map has no entry. Session storage belongs to the WKWebView's session, which outlives its WebContent process, and a cold launch starts with an empty one. That gives exactly the approved rules: "a moment away keeps it" and A8, "closing the app drops it". M4 proves both. `AssignPanel` moves `rowKey` past the restored rows' keys. The web keeps today's behaviour (`isIosApp` is false; "Reloading drops the workout" stays green).
- Fallback if M4 shows session storage does not survive: store the entry with `@capacitor/preferences` together with a launch id that `AppDelegate` writes at every cold launch, and drop entries from an older launch. This changes only `keptWork.ts`.

### 7. APNs devices share `push_subscriptions`
One table and one delete-own policy mean `unsubscribe_push(endpoint)` and `enqueue`'s "any device" rule cover both kinds without change. A new `kind` column says which kind of device a row is. For APNs, `endpoint` holds the lowercase hex device token, and `apns_environment` says which APNs host to use. A Debug build from Xcode registers with the sandbox, TestFlight with production, and sending a token to the wrong host returns `BadDeviceToken`, which would wrongly delete the row. Rejected: a separate `apns_devices` table, which duplicates the RLS and the unsubscribe and enqueue rules.

### 8. APNs is sent by the same `send-push` function, with a cached provider token
New pure module `supabase/functions/send-push/apns.ts`, with no imports. It signs the ES256 JWT with Web Crypto (`crypto.subtle`, present in Deno and Node 22+), builds the request and posts it with `fetch`. APNs answers `TooManyProviderTokenUpdates` when the token changes more often than every 20 minutes. Edge Function instances are short-lived, so the JWT is cached in `public.apns_provider_token`, with `iat` rounded down to a 30-minute window. The JWT is valid for 60 minutes.
- **HTTP/2:** APNs accepts only HTTP/2. Deno's `fetch` negotiates HTTP/2 through ALPN. That the Supabase Edge Runtime does the same is the main technical risk, so it is proven first: M1 needs neither an Apple account nor any repo code. Fallback 1: the same request through `node:http2` (`connect`, `request`), which only touches `sendApns`. Fallback 2: stop and ask the stakeholder (a relay such as Firebase Cloud Messaging is a new service; draft decision).
- A device is "gone" on HTTP 410 (`Unregistered`) or on HTTP 400 with reason `BadDeviceToken`. Any other failure (for example `DeviceTokenNotForTopic`, a configuration error) counts as failed and keeps the row, so a bad setting cannot wipe every iPhone.
- Payload: `{ "aps": { "alert": { "title", "body" }, "sound": "default" }, "url" }`, with title, body and url from the existing `messageFor`. The text is therefore the same as Web Push by construction.

### 9. Notification taps and foreground banners use the push plugin
`capacitor.config.ts` sets `PushNotifications.presentationOptions: ['banner', 'list', 'sound']`, so a notification shows while the app is open. `main.tsx` adds the `pushNotificationActionPerformed` listener before React renders. The plugin retains a cold-start tap until the listener exists. The listener sets `location.hash = tabHashFor(url)`. `tabHashFor` maps `/` to `#today`, so reminder and poke open Lịch.

### 10. Sign-out on iOS removes this iPhone's device first
`useSignOut` on iOS: read the stored token; if there is one, call `unsubscribe_push(token)`, then forget the token, then `api.signOut()`. If the network call fails, the mutation fails with the existing `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.` and the member stays signed in with notifications on. The member is never signed out while the iPhone still receives their notifications. Keeping the workout at `Bỏ thay đổi?` never calls the mutation, so nothing is turned off.

### 11. Demo group: the trial seed run against production by a maintainer script
`seed()` gains options `{ leader?, email? }` (defaults keep trial mode identical). `supabase/scripts/demo-group.ts` `resetDemoGroup()` checks the demo account, detaches it from a previous demo group, and seeds a new group with the demo account as leader "Phi Le" and nine fake members `demo-<stamp>-<n>@demo.calis.invalid`. Those emails can never match a Google account, so automatic linking has no candidate. `supabase/scripts/seed-demo.ts` runs it over a direct Postgres connection with the `postgres` client. The maintainer runs it before each Beta App Review so "today" has a workout. Before seeding it also deletes the demo account's own per-person rows (Contract, step 3), because the account keeps its user id and `day_entries (user_id, day)` and `skill_progress (user_id, skill)` would collide on the second run. Old demo groups stay, without a leader, and hold no real data; the demo account is not a person, so this is not a rewrite of anyone's history. Rejected: a SQL port of the 400-line seed (two copies to keep equal); an SQL dump from PGlite (fixed dates go stale and the user ids need remapping).
- Q9 (stakeholder): the seed keeps the real first names and the group name "Calis Lê Văn Tám" (risk R5 in the proposal).

### 12. Bundle id, scheme, versions
- Bundle id `vn.calislvt.app` (permanent once the App ID exists; O2), display name `Calis LVT`, URL scheme `calislvt`, iPhone only (`TARGETED_DEVICE_FAMILY = 1`), portrait only, deployment target 16.4.
- `MARKETING_VERSION = 0.5.2` (the repo version; any change is a version bump and is asked first). `CURRENT_PROJECT_VERSION` (build number) starts at 1 and goes up by one for every upload.

## Contract

### Data model (new migration `supabase/migrations/20261128002100_apns_devices.sql`)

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

### Database function

`public.subscribe_apns(p_token text, p_environment text) returns void`. `language plpgsql security definer set search_path = public`; `revoke execute … from public, anon; grant execute … to authenticated`.
- `auth.uid()` is null → `raise exception 'sign in first' using errcode = '42501'`.
- `t := lower(trim(p_token))`; `t !~ '^[0-9a-f]{64,200}$'` or null → `'invalid device token'`, errcode `22023`.
- `p_environment` is null or not in (`sandbox`, `production`) → `'invalid apns environment'`, errcode `22023`.
- `insert into push_subscriptions (user_id, endpoint, kind, apns_environment) values (auth.uid(), t, 'apns', p_environment) on conflict (endpoint) do update set user_id = excluded.user_id, kind = 'apns', p256dh = null, auth = null, apns_environment = excluded.apns_environment`. An iPhone that another member signs in on moves to that member, as `subscribe_push` does.

Unchanged and reused: `unsubscribe_push(p_endpoint)` (the iOS client passes its token), `enqueue`, `claim_notifications`, `evening_reminders`, the triggers.

### Row-level security
- `push_subscriptions`: unchanged. A member may select and delete their own rows, APNs ones included; nobody may insert or update directly (only through `subscribe_push` / `subscribe_apns`); other members see none.
- `apns_provider_token`: RLS on, no policy. `anon` and `authenticated` can do nothing (privileges revoked); the service role (send-push) bypasses RLS.

### `send-push` (Edge Function)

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
- `apnsJwt`: strip the PEM armour and whitespace from `p8`, decode base64, then `crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])` and `crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(header.claims))`.
- `apnsRequest`: url `${APNS_HOST[env]}/3/device/${token}`; headers `authorization: bearer <jwt>`, `apns-topic: <bundleId>`, `apns-push-type: alert`, `apns-priority: 10`, `apns-expiration: String(o.nowSec + 6 * 3600)`; body `JSON.stringify({ aps: { alert: { title, body }, sound: 'default' }, url })`.
- `sendApns`: on a non-200 answer, `reason` = `(await res.json().catch(() => ({}))).reason ?? String(res.status)`.

**`deliver.ts`:**
- `Subscription` becomes `{ id: string; endpoint: string; kind: 'web' | 'apns'; p256dh: string | null; auth: string | null; apns_environment: 'sandbox' | 'production' | null }`.
- `gone(e)` is true for `statusCode` 404 or 410, or `statusCode === 400 && reason === 'BadDeviceToken'`.
- `deliver` itself is unchanged: it still passes `JSON.stringify(messageFor(n))` to `send`.

**`index.ts`:**
- Select `id, endpoint, p256dh, auth, kind, apns_environment`.
- `send(s, message)`:
  - `kind === 'apns'`: `sendApns(fetch, s.endpoint, s.apns_environment!, JSON.parse(message), { jwt: await providerToken(), bundleId, nowSec })`.
  - Otherwise: today's `webpush.sendNotification` with `s.p256dh!` and `s.auth!`.
- `providerToken()`: read row 1 of `apns_provider_token`. If its `issued_at` equals `tokenIssuedAt(now)`, return its `jwt`. Otherwise sign a new one and `upsert({ id: 1, issued_at, jwt })`. It is called lazily, at most once per run.
- New env: `APNS_KEY_P8` (the `.p8` file's text), `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` (`vn.calislvt.app`). If any is missing, every APNs send throws `APNs is not configured` and counts as failed; Web Push is unaffected.

### Client API (`apps/web/src/shared/api/types.ts`, interface `Api`)
Add after `unsubscribePush`:
```ts
  /** Saves this iPhone's APNs device token for the signed-in member (iOS app). */
  subscribeApns(token: string, environment: 'sandbox' | 'production'): Promise<void>;
```
- `supabaseApi.ts` and `localApi.ts`: `async subscribeApns(token, environment) { await rpc('subscribe_apns', { p_token: token, p_environment: environment }); }`.
- `test/fakeApi.ts`: `subscribeApns: vi.fn(async () => undefined),`.
- The iOS app removes its device with the existing `unsubscribePush(token)`.

### iOS bridge (`apps/web/src/shared/ios/`)

**`types.ts`**
```ts
export type ApnsEnvironment = 'sandbox' | 'production';
export type IosPushState = 'denied' | 'off' | 'on';
export interface ApnsDevice { token: string; environment: ApnsEnvironment }
export interface AuthStorage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> }
```

**`calisNative.ts`**: `export const CalisNative = registerPlugin<{ webAuth(o: { url: string; callbackScheme: string }): Promise<{ url: string }>; info(): Promise<{ apnsEnvironment: ApnsEnvironment }> }>('CalisNative');` (`registerPlugin` from `@capacitor/core`).

**`iosPush.ts`** (imports `PushNotifications` from `@capacitor/push-notifications`, `Preferences` from `@capacitor/preferences`, `CalisNative`):
- `iosPushState(): Promise<IosPushState>`. `checkPermissions().receive`: `denied` → `'denied'`; `granted` and a stored token → `'on'`; else `'off'`.
- `iosEnablePush(): Promise<ApnsDevice | null>`. `requestPermissions()`; if `receive !== 'granted'`, return `null` without registering. Otherwise return `deviceToken()`.
- `deviceToken()` (not exported):
  - Add `registration` and `registrationError` listeners, then call `PushNotifications.register()`.
  - Resolve with the token from the first `registration`; reject `new Error(e.error)` on `registrationError`, or `new Error('push registration timed out')` after 15 000 ms. Remove both listeners either way.
  - Return `{ token: value.toLowerCase(), environment: (await CalisNative.info()).apnsEnvironment }`.
- `iosPushToken(): Promise<string | null>`, `iosRememberPushToken(token: string): Promise<void>`, `iosForgetPushToken(): Promise<void>`: Preferences key `calis.apnsToken`.
- `iosRefreshPushToken(): Promise<{ previous: string; device: ApnsDevice } | null>`:
  - Return `null` when no token is stored or the permission is not `granted`. It never calls `requestPermissions`.
  - Otherwise call `deviceToken()`; return `null` if the token is unchanged, else `{ previous, device }`.
- `onIosNotificationTap(go: (url: string) => void): void`: `PushNotifications.addListener('pushNotificationActionPerformed', (a) => go(typeof a.notification.data?.url === 'string' ? a.notification.data.url : '/'))`.

**`notificationTap.ts`**: `export function tabHashFor(url: string): string`. Take the part after `#` up to the first `/`. If it is one of `today`, `schedule`, `group`, `me`, `assign`, return `#<it>`; otherwise `#today`.

**`iosBridge.ts`** (the only module other code imports; aliased away on the web):
```ts
export const isIosApp: boolean = true;
export const IOS_REDIRECT = 'calislvt://auth-callback';
export const iosAuthStorage: AuthStorage | undefined = { /* Preferences.get/set/remove */ };
export async function iosWebAuth(url: string): Promise<string>;   // (await CalisNative.webAuth({ url, callbackScheme: 'calislvt' })).url
export { iosPushState, iosEnablePush, iosPushToken, iosRememberPushToken, iosForgetPushToken, iosRefreshPushToken, onIosNotificationTap } from './iosPush';
export type { ApnsDevice, ApnsEnvironment, IosPushState } from './types';
```

**`disabled.ts`**: the same exports with the same types. `isIosApp: boolean = false`, `IOS_REDIRECT = ''`, `iosAuthStorage = undefined`, `iosPushToken` resolves `null`, `iosRefreshPushToken` resolves `null`, `onIosNotificationTap` does nothing, every other function rejects `new Error('iOS app only')`. It imports nothing from `@capacitor/*`.

**`apps/web/vite.config.ts`**:
- `const ios = (process.env.VITE_IOS ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_IOS) === '1';`
- `trial && ios` → `throw new Error('VITE_IOS and VITE_LOCAL_DB cannot both be set')`.
- `ios` and no `apps/web/.env.ios.local` (`existsSync(new URL('.env.ios.local', import.meta.url))`) → `throw new Error('apps/web/.env.ios.local is missing (production VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)')`.
- Add the alias `{ find: /^(.*)\/ios\/iosBridge$/, replacement: fileURLToPath(new URL('src/shared/ios/disabled.ts', import.meta.url)) }` unless `ios`.

**Scripts:**
- `apps/web/package.json`: `"build:ios": "VITE_IOS=1 tsc -p tsconfig.json && VITE_IOS=1 vite build --mode ios --outDir dist-ios"`.
- Root `.gitignore`: add `dist-ios/`.

### Web code on iOS

**`supabaseApi.ts`**:
- `createClient(url, anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isIosApp, ...(isIosApp ? { storage: iosAuthStorage } : {}) } })`.
- `signInWithGoogle()`, when `isIosApp`, runs Decision 4, then:
  - No `data.url` → throw `error?.message ?? 'sign-in could not start'`.
  - No `code` in the callback → throw `new Error(params.get('error_description') ?? 'sign-in failed')`.
  - An `exchangeCodeForSession` error → throw its message.
  - Cancelling the sheet rejects from `iosWebAuth`.
- The web branch is today's code, unchanged.

**`SignIn.tsx`**: the mutation gets `onSuccess: () => { if (isIosApp) void qc.resetQueries({ queryKey: ['me'] }); }` (`qc = useQueryClient()`). The failure text stays `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`.

**`useSignOut.ts`** `mutationFn`:
```ts
async () => {
  if (isIosApp) {
    const token = await iosPushToken();
    if (token) { await api.unsubscribePush(token); await iosForgetPushToken(); }
  }
  await api.signOut();
}
```

**`main.tsx`**: replace the service-worker line with
```ts
if (isIosApp) onIosNotificationTap((url) => { location.hash = tabHashFor(url); });
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);
```

**`App.tsx`**: in `App()`, after the `todo` `useQuery` and before `if (!configured)`:
```ts
useEffect(() => {
  if (!isIosApp || !me.data) return;
  void (async () => {
    const r = await iosRefreshPushToken();
    if (!r) return;
    await api.subscribeApns(r.device.token, r.device.environment);
    await api.unsubscribePush(r.previous);
    await iosRememberPushToken(r.device.token);
  })().catch(() => undefined);
}, [me.data?.id]);
```

**`keptWork.ts`**: add `import { isIosApp } from './ios/iosBridge';` and `const STORE = 'calis.keptWork';`.
- `keepWork` also does `if (isIosApp) sessionStorage.setItem(STORE, JSON.stringify(entry))`.
- `forgetWork` also does `if (isIosApp) sessionStorage.removeItem(STORE)`.
- New private `restore(qc)`, called at the start of `keptWork` and `unsavedWorkout` when `isIosApp && !kept.has(qc)`: parse `sessionStorage.getItem(STORE)` into `kept`; on a parse error, remove the key.

**`AssignScreen.tsx`**: in `AssignPanel`'s `const [left] = useState(() => {`, right after `if (before?.userId !== userId) return undefined;`, add `if (before.draft) rowKey = Math.max(rowKey, ...before.draft.rows.map((r) => r.key + 1));`.

### UI contract (iOS app only; the web is unchanged)

**Tôi → `Thông báo` (`NotificationSettings.tsx`)**:
- The query becomes `useQuery({ queryKey: ['push-state'], queryFn: () => (isIosApp ? iosPushState() : pushState()), refetchOnWindowFocus: isIosApp ? 'always' : true })`. Coming back from the iPhone's Settings re-reads the permission.
- Row value: the existing `VALUE` map (`Bật`, `Tắt`, `Bị chặn`).
- Loading: no value and no body until the state is known (as today).
- iOS `off`: the existing 21:00 explanation and `Bật thông báo`. Tapping it runs:
  ```ts
  const d = await iosEnablePush();
  if (d) {
    await api.subscribeApns(d.token, d.environment);
    await iosRememberPushToken(d.token);
  }
  ```
  `done` then re-reads the state: a refusal shows `denied`, success shows `on`.
- iOS `on`:
  - `Thiết bị này đang nhận thông báo.`
  - Then `<p className="small muted">Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.</p>`
  - Then `Tắt thông báo`, which runs `const t = await iosPushToken(); if (t) await api.unsubscribePush(t); await iosForgetPushToken();`.
- iOS `denied`: `<p className="small">Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.</p>`, and no button.
- Disabled: each button is disabled while its mutation runs (as today).
- Error: `errorText(e)` under the body (as today). The token is remembered only after the server saved it.
- The iOS app never shows the `install` or `unsupported` text.

**Sign-in screen**:
- Loading: button disabled while the sheet is open.
- Failure or cancel: `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`
- Success: the `me` query refetches; then Lịch for a member, `Vào nhóm` for a new account.

**Sign-out (Tôi, `Vào nhóm`)**:
- Disabled while running.
- Failure: `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.`; nothing changes (still signed in, token kept).
- With an unsaved workout: the existing `Bỏ thay đổi?` dialog asks first.

**Unsaved input**:
- Tab switch: kept (existing).
- iOS backgrounding, even if the WebView reloads: kept (Decision 6).
- Swipe-close and relaunch: dropped (A8).
- Sign-out: asks (existing).

**Notifications**:
- Tap → the tab from `tabHashFor`.
- In the foreground → a banner, and the current tab stays.

### Native project (`apps/ios/`)

- `apps/ios/package.json`:
  - `name: "@calis/ios"`, `private: true`, `type: "module"`.
  - `dependencies`: `@capacitor/core` `9.2.0`, `@capacitor/ios` `9.2.0`, `@capacitor/push-notifications` `9.0.2`, `@capacitor/preferences` `9.0.2`.
  - `devDependencies`: `@capacitor/cli` `9.2.0`.
  - `scripts`:
    - `"sync": "npm run build:ios -w @calis/web && cap sync ios"`
    - `"open": "cap open ios"`
    - `"icons": "node scripts/icons.mjs"`
    - `"build:sim": "xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build"`
- `apps/web/package.json` `dependencies`: `@capacitor/core` `9.2.0`, `@capacitor/push-notifications` `9.0.2`, `@capacitor/preferences` `9.0.2`. Exact versions in both workspaces.
- `apps/ios/capacitor.config.ts`:
  ```ts
  import type { CapacitorConfig } from '@capacitor/cli';
  const config: CapacitorConfig = {
    appId: 'vn.calislvt.app', appName: 'Calis LVT', webDir: '../web/dist-ios', backgroundColor: '#EDF0EB',
    ios: { contentInset: 'never' },
    plugins: { PushNotifications: { presentationOptions: ['banner', 'list', 'sound'] } },
  };
  export default config;
  ```
- `apps/ios/ios/` is generated once by `npx cap add ios` (run in `apps/ios` after `npm run build:ios -w @calis/web`) and then committed, without the paths in its own `.gitignore` (`App/App/public`, `App/App/capacitor.config.json`, …). Edits after generation:
  - `App/App/CapacitorView.swift`: `makeUIViewController` returns `MainViewController()`. Append to the same file (so `project.pbxproj` needs no new file references):
    ```swift
    import AuthenticationServices

    class MainViewController: CAPBridgeViewController {
        override open func capacitorDidLoad() { bridge?.registerPluginInstance(CalisNativePlugin()) }
    }

    @objc(CalisNativePlugin)
    public class CalisNativePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
        public let identifier = "CalisNativePlugin"
        public let jsName = "CalisNative"
        public let pluginMethods: [CAPPluginMethod] = [
            CAPPluginMethod(name: "webAuth", returnType: CAPPluginReturnPromise),
            CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
        ]
        private var session: ASWebAuthenticationSession?

        @objc func webAuth(_ call: CAPPluginCall) {
            guard let raw = call.getString("url"), let url = URL(string: raw), let scheme = call.getString("callbackScheme") else {
                call.reject("bad arguments"); return
            }
            DispatchQueue.main.async {
                let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] callback, error in
                    self?.session = nil
                    if let callback = callback { call.resolve(["url": callback.absoluteString]) }
                    else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin { call.reject("sign-in cancelled", "CANCELLED") }
                    else { call.reject(error?.localizedDescription ?? "sign-in failed") }
                }
                session.presentationContextProvider = self
                session.prefersEphemeralWebBrowserSession = false
                self.session = session
                if !session.start() { self.session = nil; call.reject("sign-in could not start") }
            }
        }

        @objc func info(_ call: CAPPluginCall) {
            call.resolve(["apnsEnvironment": Bundle.main.object(forInfoDictionaryKey: "CalisApnsEnvironment") as? String ?? "production"])
        }

        public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
            bridge?.webView?.window ?? ASPresentationAnchor()
        }
    }
    ```
  - `App/App/AppDelegate.swift`: add to `AppDelegate`
    ```swift
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }
    ```
  - **new** `App/App/App.entitlements`: `<key>aps-environment</key><string>development</string>`. Xcode's App Store export re-signs it as `production`.
  - `App/App/Info.plist`:
    - `CFBundleDevelopmentRegion` = `vi`; `CFBundleDisplayName` = `Calis LVT`.
    - `UISupportedInterfaceOrientations` = Portrait only.
    - Add `NSCameraUsageDescription` = `Chụp ảnh để đăng lên nhóm hoặc thử thách.`
    - Add `NSPhotoLibraryUsageDescription` = `Chọn ảnh để đăng lên nhóm hoặc thử thách.`
    - Add `ITSAppUsesNonExemptEncryption` = `false`.
    - Add `CalisApnsEnvironment` = `$(APNS_ENVIRONMENT)`.
  - `App/App.xcodeproj/project.pbxproj`:
    - Every `IPHONEOS_DEPLOYMENT_TARGET = 16.0;` → `16.4;`.
    - In the two target build configurations (the blocks containing `INFOPLIST_FILE = App/Info.plist;`):
      - `PRODUCT_BUNDLE_IDENTIFIER = vn.calislvt.app;`
      - `TARGETED_DEVICE_FAMILY = 1;`
      - `MARKETING_VERSION = 0.5.2;`
      - add `CODE_SIGN_ENTITLEMENTS = App/App.entitlements;`
      - add `APNS_ENVIRONMENT = sandbox;` in the Debug block and `APNS_ENVIRONMENT = production;` in the Release block.
  - Icons: **new** `apps/ios/scripts/icons.mjs` (Playwright's Chromium, already installed for e2e) renders `apps/web/public/icon.svg`:
    - at 1024×1024 on `#1D6A4F`, without alpha, to `App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`;
    - at 512×512, centred on a 2732×2732 `#EDF0EB` canvas, to the three `Splash.imageset/splash-2732x2732*.png`.
  
  The PNGs are generated from the one source and committed.

### Seed and trial data

- Trial mode: unchanged. `seed(db)` without options gives the same group (the e2e run and "Trial mode unchanged on the web" prove it).
- **new** `apps/web/src/shared/api/local/localDbTypes.ts`:
  - `export type Row = Record<string, unknown>;`
  - `export interface Tx { query<T = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[]; fields: Array<{ name: string }> }> }`. `fields` is the column list, as PGlite returns it; `localApi.ts` `rpc()` reads `r.fields` to unwrap scalar results, so it compiles unchanged.
  - `export interface LocalDb` (moved verbatim from `localDb.ts`).
  
  `localDb.ts` deletes its own `Tx`, `Row` and `LocalDb` and adds `export type { LocalDb, Row, Tx } from './localDbTypes';`. `seed.ts` imports its types from `./localDbTypes`.
- `seed.ts`: `export async function seed(db: LocalDb, opts: { leader?: string; email?: (n: number) => string } = {})`:
  - Phi Le: `opts.leader ?? await account('phi@trial.local')`.
  - The member at position `k` (1–9): `account(opts.email ? opts.email(k) : \`m${k}@trial.local\`)`.
  - Nothing else changes.
- **new** `supabase/scripts/demo-group.ts`: `export async function resetDemoGroup(db: LocalDb, demoEmail: string, stamp: string): Promise<{ groupId: string; leaderId: string }>`.
  1. `select id from auth.users where lower(email) = lower($1)`. No row → throw `demo account not found: sign in once with it first`.
  2. If it has a membership, count the other members of that group whose `auth.users.email not like '%@demo.calis.invalid'`. More than 0 → throw `the demo account is in a real group; nothing was changed`. Otherwise `delete from public.memberships where user_id = $1`.
  3. Always (first run included), delete the demo account's per-person rows, each scoped to `user_id = $1` (the demo id) only:
     `delete from public.day_entries where user_id = $1`, then the same for `public.fitness_tests`, `public.body_metrics`, `public.skill_progress` and `public.member_plans`.
     These are the tables with a `user_id` column whose rows belong to the person, not to a group object. Checked 2026-12-21 by running the seed for a demo leader in PGlite: the leader gets rows in `day_entries` (23), `fitness_tests` (15), `body_metrics` (15) and `skill_progress` (2); the second run failed on `day_entries_pkey`, and `skill_progress (user_id, skill)` is the other primary key that would collide. `member_plans` is included because `unique (user_id, effective_from)` collides as soon as a plan is set for the account.
     Rows tied to the old group's own objects stay: `rsvps`, `checkins`, `reactions`, `comments`, `challenge_members`, `challenge_entries`, `feed_events.actor`, `invites`, `assignments`, `challenges`. Their keys include an object of the old group, so they cannot collide, and RLS hides them from the new group. `push_subscriptions` and `notification_queue` also stay (the reviewer's device keeps working).
  4. `await seed(db, { leader: id, email: (n) => \`demo-${stamp}-${n}@demo.calis.invalid\` })`. Return the new `group_id` and the id.
  
  Import paths carry `.ts`: `../../apps/web/src/shared/api/local/seed.ts`, plus a type-only import of `localDbTypes.ts`.
- **new** `supabase/scripts/seed-demo.ts`: requires env `DATABASE_URL` (Supabase → Connect → Session pooler, port 5432) and `DEMO_EMAIL`, else exits 1 with `Set DATABASE_URL and DEMO_EMAIL`.
  - `const sql = postgres(DATABASE_URL, { max: 1, prepare: false, types: { keep: { to: 25, from: [1082, 1083, 1114, 1184], serialize: (x: string) => x, parse: (x: string) => x }, num: { to: 1700, from: [1700], serialize: String, parse: Number } } })`, as PGlite parses in `localDb.ts`.
  - `admin(q, p = [])` → `sql.begin((tx) => tx.unsafe(q, p))`.
  - `as(uid, fn)` → `sql.begin(async (tx) => { await tx.unsafe(\`select set_config('request.jwt.claim.sub', $1, true)\`, [uid]); await tx.unsafe('set local role authenticated'); return fn({ query: async (q, p = []) => { const r = await tx.unsafe(q, p); return { rows: [...r], fields: (r.columns ?? []).map((c) => ({ name: c.name })) }; } }); })`.
  - Then `resetDemoGroup(db, DEMO_EMAIL, <UTC yyyymmddHHMMss>)`. Print `Demo group <id> is ready for <email>` and `sql.end()`.
- `supabase/package.json`: `devDependencies: { "postgres": "4.3.0" }`, `scripts.seed:demo: "node scripts/seed-demo.ts"` (Node 26 strips types).
- `supabase/tsconfig.json`: `"include": ["tests/**/*.ts", "scripts/**/*.ts"]`, `compilerOptions.allowImportingTsExtensions: true`.
- `supabase/tests/harness.ts`, `TestDb`: add
  ```ts
  /** Runs fn in one transaction as a signed-in user (row-level security on), like LocalDb.as. */
  async asTx<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T>   // Tx imported (type-only) from apps/web/src/shared/api/local/localDbTypes.ts; PGlite's transaction satisfies it
  ```
  The body is `localDb.ts` `as()` over `this.pg.transaction`, preceded by `await this.pg.exec('reset role;')`.

### Privacy page (`apps/web/public/privacy.html`)
- Intro paragraph: after `…chỉ người có mã mời của nhóm mới vào được.` add ` Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple.`
- List "Thông tin bạn nhập trong ứng dụng": after the push item add `<li>Trên app iPhone: mã thông báo của iPhone (device token) chỉ được lưu khi bạn bật thông báo trong app, để gửi thông báo đến iPhone đó. Tắt thông báo hoặc đăng xuất trong app sẽ xóa mã này.</li>`
- "Nơi lưu trữ": append ` Thông báo đến iPhone được gửi qua dịch vụ Apple Push Notification của Apple.`

### Manual operations, in order (copy into `README.md` "iOS app"; no secret or key is ever written into the repo)

Day 1, no Apple account needed:
- **M1** (below): the HTTP/2 probe on the **dev** Supabase project. If it fails, stop and use Decision 8's fallback before Part 1 merges.

Apple (maintainer, the Account Holder):
- **O1** Enrol in the Apple Developer Program as an individual with the maintainer's Apple ID (two-factor on) and pay 99 USD/year. Approval can take up to 48 hours.
- **O2** Certificates, Identifiers & Profiles → Identifiers → App ID `vn.calislvt.app`, capability Push Notifications.
- **O3** Keys → new key with Apple Push Notifications service. Download `AuthKey_<KEYID>.p8` once (keep it in a password manager); note the Key ID and the Team ID.
- **O4** App Store Connect → Apps → New App: iOS, name `Calis LVT` (if taken: `Calis Lê Văn Tám`), primary language Vietnamese, bundle ID `vn.calislvt.app`, SKU `calislvt`.

Supabase and Google (dev project first, then prod):
- **O5** Apply migration `20261128002100_apns_devices.sql` (`supabase db push`; asked first).
- **O6** Authentication → URL Configuration → Redirect URLs: add `calislvt://auth-callback`.
- **O7** Google Cloud console → OAuth consent screen: publishing status is "In production". Do not change the OAuth client.
- **O8** `supabase secrets set APNS_KEY_P8="$(cat AuthKey_<KEYID>.p8)" APNS_KEY_ID=<KEYID> APNS_TEAM_ID=<TEAMID> APNS_BUNDLE_ID=vn.calislvt.app`, then `supabase functions deploy send-push` (asked first).

Demo account (prod):
- **O9** Create a new Gmail account for review only. Set the recovery email to the maintainer's; no phone-based 2-Step Verification. Sign in with it once on the web app (prod) and stop at `Vào nhóm`; sign in once more from the maintainer's iPhone so Google knows a second device.
- **O10** Before each Beta App Review submission: `DATABASE_URL=… DEMO_EMAIL=… npm run seed:demo -w @calis/db`.

Build and upload (maintainer's Mac):
- **O11** `apps/web/.env.ios.local` with the prod `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **O12** `npm run sync -w @calis/ios` and `npm run open -w @calis/ios`. In Xcode → target App → Signing & Capabilities:
  - Team = the maintainer's; "Automatically manage signing" on; the Push Notifications capability is listed.
  - Raise Build (`CURRENT_PROJECT_VERSION`) by one.
  
  Then Product → Archive → Distribute App → App Store Connect → Upload (asked first).
- **O13** TestFlight → Test Information:
  - Beta App Description; feedback email; Privacy Policy URL `https://<web domain>/privacy.html`.
  - Sign-in required: yes, with the demo Gmail and password. Notes: "Tap Đăng nhập bằng Google, choose this account. If Google asks to verify, choose 'Confirm your recovery email' and enter <recovery email>."
- **O14** External Testing → group `Nhóm Calis` → add the build → Submit for Review. After approval, enable the Public Link (tester limit 20) and post it only in the group's chat (A11).
- **O15** A calendar reminder 80 days after each upload: O10–O14 again with a new build number.

If Beta App Review rejects the build (Q8):
- **O16** Internal Testing. Add each member as an App Store Connect user (Users and Access, role "Customer Support"), create an internal group, add the build, and send the invitations.
- Then open a follow-up change for Sign in with Apple and in-app account deletion.

## Module map

Every path exists unless marked **new**. Part 0 runs first and alone, because it owns every dependency, the lockfile and the bridge files the other parts import. Parts 1–6 then touch disjoint files and run in parallel. Part 7 is the TL's docs at close.

### Part 0 `[ui]` foundation: dependencies, Capacitor project, iOS bridge (sequential, first)
- `apps/web/package.json` (dependencies, `build:ios`), **new** `apps/ios/package.json`, `supabase/package.json` (`postgres`, `seed:demo`), `package-lock.json` (`npm install`), `.gitignore` (`dist-ios/`).
- **new** `apps/ios/capacitor.config.ts`; **new** `apps/ios/ios/**` from `npx cap add ios` (unedited in this part).
- **new** `apps/web/src/shared/ios/{types,calisNative,iosPush,notificationTap,iosBridge,disabled}.ts`. For `disabled.ts`, imitate `apps/web/src/shared/api/local/disabled.ts`.
- `apps/web/vite.config.ts`: the alias and the two guards; imitate the trial alias.
- `apps/web/src/shared/api/types.ts`, `supabaseApi.ts`, `local/localApi.ts`, `apps/web/src/test/fakeApi.ts`: `subscribeApns` only, inserted after `unsubscribePush` in each.
- **new** `apps/web/src/test/iosBridgeMock.ts`:
  - `export const iosBridge` is a mutable object with every `iosBridge.ts` export: `isIosApp`, `IOS_REDIRECT: 'calislvt://auth-callback'`, `iosAuthStorage: undefined`, and a `vi.fn()` for each function.
  - `export function resetIosBridge(ios: boolean)` sets `isIosApp` and the defaults:
    - `iosPushState` → `'off'`, `iosEnablePush` → `null`, `iosPushToken` → `null`, `iosRefreshPushToken` → `null`;
    - `iosRememberPushToken` and `iosForgetPushToken` → `undefined`;
    - `iosWebAuth` → rejects `sign-in cancelled`; `onIosNotificationTap` → `undefined`.
  
  Usage in a test file: `vi.mock('<rel>/shared/ios/iosBridge', async () => (await import('<rel>/test/iosBridgeMock')).iosBridge);`.
- **new** `apps/web/src/shared/ios/iosPush.test.ts`; mocks `@capacitor/push-notifications` (`PushNotifications.{checkPermissions, requestPermissions, register, addListener}`; `addListener` returns `Promise<{ remove }>` and records the callbacks), `@capacitor/preferences` (`Preferences.{get,set,remove}` over a `Map`) and `./calisNative` (`CalisNative.info` → `{ apnsEnvironment: 'sandbox' }`).
- **new** `apps/web/src/shared/ios/notificationTap.test.ts`: no mocks; imports `messageFor` from `../../../../../supabase/functions/send-push/deliver`.
- `.github/workflows/ci.yml`: after `npm run build -w @calis/web`, add `- run: "! grep -rqi 'capacitor' apps/web/dist"` with the comment `# The iOS bridge must never reach the web build (knowledge/decisions/ios-shell.md).`

### Part 1 `[db]` APNs devices and delivery
- **new** `supabase/migrations/20261128002100_apns_devices.sql`; imitate `20261128001200_push_delivery.sql` and `join_group`'s checks in `20261128000100_membership.sql`.
- **new** `supabase/functions/send-push/apns.ts`; `supabase/functions/send-push/deliver.ts`; `supabase/functions/send-push/index.ts`. Imitate `deliver.ts` (pure, no imports).
- **new** `supabase/tests/apns-devices.test.ts`; imitate `challenges-notifications.test.ts` (`setupGroup`, `queued`, `subscribe` helpers).
- **new** `supabase/tests/apns.test.ts`; no mocks. It generates a P-256 key with `crypto.subtle.generateKey`, exports PKCS#8 as PEM and verifies the JWT signature with the public key.
- `supabase/tests/send-push.test.ts`: the `sub()` helper gets `kind: 'web', apns_environment: null`; add an `apnsSub(id)` helper.

### Part 2 `[db]` demo group and trial guard
- **new** `apps/web/src/shared/api/local/localDbTypes.ts`; `apps/web/src/shared/api/local/localDb.ts`; `apps/web/src/shared/api/local/seed.ts`.
- **new** `supabase/scripts/demo-group.ts`, **new** `supabase/scripts/seed-demo.ts`; `supabase/tsconfig.json`; `supabase/tests/harness.ts` (`asTx`).
- **new** `supabase/tests/ios-app.test.ts`; imitate `community-profile.test.ts`. LocalDb adapter: `{ admin: (s, p) => g.db.admin(s, p), as: (u, fn) => g.db.asTx(u, fn) }`.
- `apps/web/e2e/app-shell.spec.ts`: one new test; imitate `Try without a server`.

### Part 3 `[ui]` sign-in, sign-out, taps and launch
- `apps/web/src/shared/api/supabaseApi.ts` (client options, iOS `signInWithGoogle`), `apps/web/src/features/onboarding/SignIn.tsx`, `apps/web/src/shared/useSignOut.ts`, `apps/web/src/app/main.tsx`, `apps/web/src/app/App.tsx`.
- **new** `apps/web/src/app/ios.test.tsx`: imitate `app.test.tsx`.
  - Mocks: `../shared/api` → `{ trial: false, configured: true, get api() { return h.api; } }`; `./TrialBar` → `{ TrialWho: () => null }`; `../shared/ios/iosBridge` → `iosBridgeMock` with `resetIosBridge(true)` in `beforeEach`.
  - The tree reads `isIosApp`, `iosRefreshPushToken`, `iosPushState`, `iosPushToken`, `iosForgetPushToken`, `iosEnablePush`, `iosRememberPushToken` and `api.me`, `api.signInWithGoogle`, `api.planOverview`.
- **new** `apps/web/src/shared/api/iosSignIn.test.ts`:
  - `vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co')` and `vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k')` before `await import('./supabaseApi')`.
  - Mock `@supabase/supabase-js` → `{ createClient: vi.fn(() => client) }`, where `client.auth` has `signInWithOAuth`, `exchangeCodeForSession`, `getSession` and `signOut` as `vi.fn`s.
  - Mock `../ios/iosBridge` → `iosBridgeMock`, with `isIosApp = true` and `iosAuthStorage` set to a sentinel object before the import.
- `apps/web/src/shared/signOut.test.tsx`: add the `iosBridge` mock (`./ios/iosBridge`); `resetIosBridge(false)` in the existing `beforeEach`; a new `describe('iOS app')` with `resetIosBridge(true)`.
- `apps/web/src/app/app.test.tsx`: add the `iosBridge` mock with `resetIosBridge(false)` and the test `Web sign-in unchanged after the iOS app`.

### Part 4 `[ui]` notification settings on iOS
- `apps/web/src/features/profile/NotificationSettings.tsx`.
- `apps/web/src/features/profile/notifications.test.tsx`:
  - Add the `iosBridge` mock (`../../shared/ios/iosBridge`); `resetIosBridge(false)` in the existing `beforeEach`.
  - A new `describe('iOS app')` with `resetIosBridge(true)`. It renders `<ProfileScreen />`, whose tree also reads `isIosApp`, `iosPushToken` and `iosForgetPushToken` (via `useSignOut`).

### Part 5 `[ui]` unsaved workout across a WebView reload
- `apps/web/src/shared/keptWork.ts`, `apps/web/src/features/assignments/AssignScreen.tsx`.
- **new** `apps/web/src/shared/keptWork.test.ts`: mocks `./ios/iosBridge` (`iosBridgeMock`); `sessionStorage.clear()` in `beforeEach`.
- `apps/web/src/features/assignments/assign.test.tsx`:
  - Add the `iosBridge` mock with `resetIosBridge(false)` in `beforeEach` and `sessionStorage.clear()` in `afterEach`.
  - The four new tests set `iosBridge.isIosApp = true`.
  - For the reload test, render with an explicit client: `render(<ChakraProvider value={system}><QueryClientProvider client={qc}><AssignScreen /></QueryClientProvider></ChakraProvider>)`; the imports already exist in the file.

### Part 6 `[ios]` native glue, privacy page
- `apps/ios/ios/App/App/CapacitorView.swift`, `AppDelegate.swift`, `Info.plist`, **new** `App.entitlements`, `apps/ios/ios/App/App.xcodeproj/project.pbxproj`; imitate the Capacitor template files themselves.
- **new** `apps/ios/scripts/icons.mjs`; the generated PNGs in `Assets.xcassets`. Imitate the Playwright usage in `apps/web/e2e/visual-parity.spec.ts`.
- `apps/web/public/privacy.html`; **new** `apps/web/src/shared/privacy.test.ts` (no mocks; `readFileSync(resolve(process.cwd(), 'public/privacy.html'), 'utf8')`; the vitest cwd is `apps/web`, and under jsdom `import.meta.url` is not a file URL).

### Part 7 docs (TL at close, after merge)
- `README.md`: new section "iOS app" with M1 and O1–O16 in order (names only, no values) and the commands. "Push notifications" gains the `APNS_*` secrets.
- `CLAUDE.md`:
  - Folders: lane `[ios]` `apps/ios/`.
  - Commands: `npm run build:ios -w @calis/web`, `npm run sync -w @calis/ios`, `npm run build:sim -w @calis/ios`, `npm run seed:demo -w @calis/db`.
  - Environment quirks: the first `build:sim` resolves Swift packages from GitHub.
- `knowledge/decisions/web-push.md`: one line pointing to `ios-shell.md` for APNs. `knowledge/product/overview.md` ("Last updated", the iOS client), `knowledge/log.md`.
- `docs/ui-spec.md`: the two new iOS texts in Tôi → Thông báo.

## Test strategy

Layers:
- Database rules on PGlite (`npm test -w @calis/db`).
- Pure delivery and APNs request building in Node (same workspace).
- Screens and the bridge logic with the fake API and `iosBridgeMock` (`npm test -w @calis/web`).
- Trial mode in Playwright.

The native shell, real APNs, Apple's review and TestFlight cannot run in CI, so they are manual checks with their reasons. The TL's report lists every M-check with its result.

### Test file headers
- `supabase/tests/apns-devices.test.ts`: `// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications, Delivery to the iOS app, Hint against duplicate notifications on the iOS app); ios-app (Web app keeps working alongside the iOS app) — change ios-app-testflight`
- `supabase/tests/apns.test.ts`: `// spec: notifications (Delivery to the iOS app) — change ios-app-testflight`
- `supabase/tests/send-push.test.ts`: add `//   Delivery to the iOS app (change ios-app-testflight): "Web and iOS devices both receive", "Uninstalled iOS app is removed", "Web hint leaves the web device on".`
- `supabase/tests/ios-app.test.ts`: `// spec: ios-app (Apple's review uses a separate demo group, Same group data and rules on the iOS app) — change ios-app-testflight`
- `apps/web/src/app/ios.test.tsx`: `// spec: ios-app (Sign in on the iOS app with Google, Same group data and rules on the iOS app, Install the iOS app from a public TestFlight link); notifications (Opt-in on the iOS app) — change ios-app-testflight`
- `apps/web/src/shared/api/iosSignIn.test.ts`: `// spec: ios-app (Sign in on the iOS app with Google) — change ios-app-testflight`
- `apps/web/src/shared/ios/iosPush.test.ts`: `// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications) — change ios-app-testflight`
- `apps/web/src/shared/ios/notificationTap.test.ts`: `// spec: notifications (Tapping a notification on the iOS app) — change ios-app-testflight`
- `apps/web/src/shared/keptWork.test.ts`: `// spec: ios-app (Unsaved workout on the iOS app) — change ios-app-testflight`
- `apps/web/src/shared/privacy.test.ts`: `// spec: ios-app (Privacy page names the iOS app) — change ios-app-testflight`
- `signOut.test.tsx`, `notifications.test.tsx`, `assign.test.tsx`, `app.test.tsx`, `app-shell.spec.ts`: add a header line naming the new requirement and its tests, as `assign.test.tsx` does for change `google-sign-in`.

### Scenario → test

**ios-app**

| Scenario | Layer · file | What the test does |
|---|---|---|
| Member installs from the TestFlight link | manual · M10 | Apple's install flow. |
| Stranger with the link sees only the code entry | component · ios + db (exists: google-sign-in "Signed-in non-member reads no group data") + M11 | `me` → `null`: `Vào nhóm`, `Mã mời`, `Tên hiển thị`; none of the tab names. |
| Installed build still opens after seven days | manual · M12 | Needs eight real days; the session is in Preferences (Decision 5). |
| Demo account sees only the demo group | db · ios-app | `setupGroup`; real member Leo records a test (feed event). Create `demo@example.com`, `resetDemoGroup(adapter, 'demo@example.com', 's1')`. As the demo account: `day_roster(app_today())` user ids ⊆ demo group members and include the demo account; `feed_events`, `challenges`, `profiles` and `memberships` rows of the real group → 0. |
| Real member sees nothing of the demo group | db · ios-app | As Leo: the same reads return no row whose `user_id`/`actor`/`group_id` belongs to the demo group. |
| Reviewer signs in with the demo account | manual · M13 | Apple's reviewer. |
| Privacy page mentions the iOS app and its notification token | unit · privacy | The file contains `TestFlight`, `mã thông báo của iPhone (device token) chỉ được lưu khi bạn bật thông báo trong app` and `đăng xuất trong app sẽ xóa mã này`. |
| New build uploaded before day 90 | manual · M14 | An operations duty (O15). |
| Expired build sends the member to the web app | manual · M14 | Needs an expired TestFlight build. |
| iOS sign-in screen offers only Google | component · ios | `me` rejects `not signed in`: button `Đăng nhập bằng Google`; `queryByRole('textbox')` is null; no password field. |
| Member who joined on the web goes straight in on iOS | component · ios + M3 | `me` rejects, click the button → `signInWithGoogle` resolves and `me` → `leo`: tab `Lịch` shown, no `Vào nhóm`. |
| First sign-in on iOS shows the code entry | component · ios + M3 | Same, `me` → `null`: `Vào nhóm` with `Mã mời` and `Tên hiển thị`. |
| Cancelled Google sign-in on iOS stays signed out | component · ios + unit · iosSignIn + M3 | UI: `signInWithGoogle` rejects `sign-in cancelled` → `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`, button enabled. iosSignIn: `iosWebAuth` rejects → rejects, `exchangeCodeForSession` not called; callback `calislvt://auth-callback?error=access_denied&error_description=x` → rejects `x`; callback with `?code=abc` → `exchangeCodeForSession('abc')`. Also: `signInWithOAuth` called with `redirectTo: 'calislvt://auth-callback'`, `skipBrowserRedirect: true`; `createClient` got `detectSessionInUrl: false` and the sentinel `storage`. |
| Reopening the iOS app keeps a member signed in | component · ios + M3 | Unmount, fresh `<App />` with `me` → `leo`: `Lịch`, no sign-in button. |
| Member signs out on the iOS app | component · signOut (iOS) + M3 | Click `Đăng xuất` → `signOut` called once; `Gate` shows `Đã đăng xuất`. |
| Signing out on iOS keeps the web signed in | manual · M3 | Needs two real sessions; `scope: 'local'` is unchanged. |
| Day completed on iOS shows on the web | manual · M5 | Two clients on one database; the RPC is tested in `daily-log.test.ts`. |
| Member on iOS has no Giao bài tab | component · ios | `me` → `leo`: tabs `Lịch`, `Tập chung`, `Nhóm`, `Tôi`; no `Giao bài`. |
| Leader on iOS sees Giao bài | component · ios | `me` → `phi`: `Giao bài` shown. |
| Hidden body metrics stay hidden on iOS | db · ios-app | Becky sets `privacy = 'private'`, records waist twice; as Leo `body_summary(becky)` → 0 rows. |
| Smallest supported iPhone | manual · M6 + e2e (exists: layout at 360px) | WKWebView on a 375pt simulator. |
| Switching tabs on iOS keeps the unsaved workout | component · assign | `isIosApp = true`; as `Another screen`: `Bài mới` with a note, `Sang Lịch`, `Về Giao bài` → the editor shows the note. |
| Leaving the iOS app for a moment keeps the unsaved workout | component · assign + M4 | `isIosApp = true`: `Sửa bài` with a typed note; unmount; new `QueryClient`; render `<AssignScreen />` with it → the editor shows the note; `+ Thêm bài` adds a row without a duplicate React key (no `console.error`). |
| Sign-out on iOS with an unsaved workout asks first | component · assign | `isIosApp = true`, as `Sign-out with an unsaved workout asks first`: dialog `Bỏ thay đổi?`; `signOut` and `unsubscribePush` not called. |
| Web sign-in unchanged after the iOS app | component · app | `isIosApp = false`: as `Returning member skips the code entry`; also `iosRefreshPushToken` not called. CI grep for `capacitor`. |
| Web-only member keeps web notifications | db · apns-devices | Becky `subscribe_push` only; Leo pokes Becky → one `poke` queued; her row stays `kind = 'web'`. |
| Web sign-out still keeps notifications | component · signOut | `isIosApp = false`: `Đăng xuất` → `signOut` called, `unsubscribePush` and `iosPushToken` not called. |
| Trial mode unchanged on the web | e2e · app-shell | As `Try without a server`: Lịch of the sample group; the member picker switches to `Đông`. |

**notifications**

| Scenario | Layer · file | What the test does |
|---|---|---|
| No permission, Turn notifications on, Turn notifications off, iPhone app not on the Home Screen | db + component (exist, unchanged) | The MODIFIED GIVEN matches the existing `Turn notifications off` test (one device). |
| iOS app does not ask on launch | component · ios + unit · iosPush + M7 | ios: `<App />` as Leo → `iosEnablePush` not called. iosPush: `iosRefreshPushToken` with a stored token and `granted` → `register` called, `requestPermissions` never called; with no token → returns `null`, nothing called. |
| Turn notifications on in the iOS app | component · notifications (iOS) + db · apns-devices + M7 | UI: state `off` → open `Thông báo`, `Bật thông báo` → `iosEnablePush` → `{ token: 'ab…' (64 hex), environment: 'sandbox' }` → `subscribeApns('ab…', 'sandbox')`, then `iosRememberPushToken('ab…')`. DB: `subscribe_apns(upper-case token, 'production')` → one row `kind 'apns'`, lowercase endpoint, null keys; a poke is then queued; errors: anon → `sign in first`, `'xyz'` → `invalid device token`, `'beta'` → `invalid apns environment`; the same token from another member moves the row. |
| Refused permission on iOS saves no device | component · notifications (iOS) + unit · iosPush | UI: `iosEnablePush` → `null` → `subscribeApns` and `iosRememberPushToken` not called. iosPush: `requestPermissions` → `denied` → `null`, `register` not called. |
| Blocked notifications on iOS point to Settings | component · notifications (iOS) | State `denied`: the exact text, no `Bật thông báo`, row value `Bị chặn`. |
| iOS app shows the button, not the Home Screen hint | component · notifications (iOS) | State `off`: `Bật thông báo`; no `Thêm vào MH chính`; the web `pushState` not called. |
| Turning off on iOS keeps the web device | db · apns-devices + component · notifications (iOS) | DB: Becky has web and APNs rows; `unsubscribe_push(token)` as Becky → only the web row is left; a poke is queued. UI: state `on`, `Tắt thông báo` → `unsubscribePush(token)` then `iosForgetPushToken`. |
| iOS notifications on shows the web hint | component · notifications (iOS) | State `on`: the exact hint text. |
| iOS notifications off shows no web hint | component · notifications (iOS) | State `off`: no text starting `Nếu đã bật thông báo ở bản web`. |
| Web hint leaves the web device on | send-push | `deliver` a poke for Leo with `[webSub, apnsSub]` → `send` called once for each, `remove` not called. |
| Sign-out on iOS stops that iPhone's notifications | component · signOut (iOS) + M8 | `iosPushToken` → `'ab…'`: `Đăng xuất` → `unsubscribePush('ab…')`, then `iosForgetPushToken`, then `signOut` (call order checked with `mock.invocationCallOrder`). `unsubscribePush` rejects → `signOut` not called, `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.` |
| Sign-out on iOS keeps the web device's notifications | db · apns-devices | Leo has web and APNs rows; `unsubscribe_push(apns token)` as Leo (what sign-out sends) → the web row stays; Becky pokes Leo → one `poke` queued. |
| Signing in again on iOS shows Bật thông báo | unit · iosPush | `granted`, token stored, `iosForgetPushToken()` → `iosPushState()` is `'off'`. |
| Keeping the workout at sign-out keeps notifications | component · assign | `isIosApp = true`, `iosPushToken` → `'ab…'`; dirty `Sửa bài`, `Đăng xuất`, `Tiếp tục sửa` → `unsubscribePush`, `iosForgetPushToken` and `signOut` not called. |
| Poke reaches the iOS app | db · apns-devices + M7 | Leo has only an APNs row; Becky pokes → one `poke` queued for Leo. |
| Same text on iOS as on the web | unit · apns | `apnsRequest(token, 'production', messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa' } }), o)`: the body's `aps.alert.title` is `Buổi tập chung bị hủy`, `aps.alert.body` contains `Trời mưa`, `url` `/#schedule`; url host `api.push.apple.com`; headers `apns-topic`, `apns-push-type: alert`, `authorization: bearer …`. Also: `sandbox` → `api.sandbox.push.apple.com`; `apnsJwt` verifies with the public key and has `iat = tokenIssuedAt(now)`; two calls in the same window share `iat`; `sendApns` with a fake `fetch` answering 410 `{"reason":"Unregistered"}` throws `statusCode 410`. |
| Web and iOS devices both receive | send-push | The reminder for Becky with `[webSub, apnsSub]` → `send` called twice, once per sub. |
| Uninstalled iOS app is removed | send-push + M9 | `apnsSub` throws `{ statusCode: 410, reason: 'Unregistered' }` → removed, web sub still sent; `{ statusCode: 400, reason: 'BadDeviceToken' }` → removed; `{ statusCode: 400, reason: 'DeviceTokenNotForTopic' }` → not removed, `failed` 1. |
| Tapping a reminder on iOS opens Lịch | unit · notificationTap + M7 | `tabHashFor(messageFor({ kind: 'reminder', payload: {} }).url)` → `#today`. |
| Tapping a poke on iOS opens Lịch | unit · notificationTap | `poke` → `#today`. |
| Tapping a personal workout on iOS opens Lịch | unit · notificationTap | `assigned` → `#today`. |
| Tapping a cancelled session on iOS opens Tập chung | unit · notificationTap | `session_cancelled` → `#schedule`. |
| Tapping a comment on iOS opens Nhóm | unit · notificationTap | `comment` → `#group`; also `tabHashFor('/#nowhere')` → `#today`. |
| Notification while the iOS app is open shows a banner | manual · M7 | iOS presentation options cannot run in jsdom. |

Support tests (no scenario name; they guard the contract): DB `apns_provider_token` is unreadable as a member (`permission denied` or 0 rows); `resetDemoGroup` twice moves the demo account to a fresh group and leaves the real group untouched, and after the second run the demo account has the same number of `day_entries`, `fitness_tests`, `body_metrics` and `skill_progress` rows as after the first (no duplicates, no key error); `resetDemoGroup` refuses (`the demo account is in a real group; nothing was changed`) when the demo account is a member of the `setupGroup` group; `keptWork.test.ts`: on iOS `keepWork` writes `calis.keptWork`, a new `QueryClient` gets the entry back through `keptWork(qc)`, `forgetWork` clears it; with `isIosApp = false` nothing is written.

### Manual checks

M1 and M2 run on the **dev** project with a hand-made Edge Function created in the dashboard (Edge Functions → Deploy a new function → via Editor, name `apns-probe`), deleted afterwards. M3–M9 use a Debug build against the dev project (`apps/web/.env.ios.local` pointing at dev for that run): `npm run sync -w @calis/ios`, then run from Xcode on the iOS 16.4 simulator (M3–M6) or the maintainer's iPhone (M7–M9; push needs a device).

| # | Steps | Expected |
|---|---|---|
| M1 | Day 1. Function body: `Deno.serve(async () => { const r = await fetch('https://api.sandbox.push.apple.com/3/device/' + '0'.repeat(64), { method: 'POST', headers: { 'apns-topic': 'vn.calislvt.app', 'apns-push-type': 'alert' }, body: '{"aps":{"alert":"x"}}' }); return new Response(r.status + ' ' + await r.text()); });` Invoke it (dashboard "Test"). | `403 {"reason":"MissingProviderToken"}`: APNs answered over HTTP/2. A thrown error or a protocol error fails M1 → Decision 8 fallback 1 (`node:http2`), retest, else ask. | **Result: PASS 2026-12-21** on calis-dev (`wqaoorkqclkoeteweyqa`): `403 {"reason":"MissingProviderToken"}` over HTTP/2; probe function deleted afterwards (404 confirmed).
| M2 | After O3 and O8: in `apns-probe`, import nothing, paste `apnsJwt` from `apns.ts`, send with `authorization: bearer <jwt>` (secrets from env). | `400 {"reason":"BadDeviceToken"}`: the JWT is accepted. `403 InvalidProviderToken` → wrong key, Key ID or Team ID. |
| M3 | Simulator: launch, `Đăng nhập bằng Google`; cancel the system alert; again, cancel on Google's page; again, sign in with a member account; swipe-close and relaunch; on the web, sign in with the same account; on iOS, Tôi → `Đăng xuất`; relaunch; refresh the web tab. Repeat sign-in with a new Google account. | Cancel → `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` twice. Member → Lịch with the same role and level as on the web; relaunch → Lịch. After sign-out → sign-in screen, also after relaunch; the web is still signed in. New account → `Vào nhóm` only. |
| M4 | Simulator, leader: Giao bài → `Sửa bài`, type a note. Home, then in Terminal kill the simulator's WebContent process (`ps -ax -o pid,command \| grep -i 'CoreSimulator.*WebContent'`, `kill -9 <pid>`), reopen the app. Then swipe-close the app and relaunch. | After the kill the page reloads and the editor shows the note. After the swipe-close the workout is gone (A8). If the note is lost after the kill → Decision 6 fallback. |
| M5 | iOS: complete today's workout; web: open Lịch. | The web shows the day completed. |
| M6 | iPhone SE (3rd generation) simulator, iOS 16.4 runtime (Xcode → Settings → Components); light and dark; open each tab as the leader; open the photo picker in Nhóm. | No sideways scroll; controls ≥ 44pt; text ≥ 11pt; content clear of the status bar and home indicator; the picker opens and the camera asks with `Chụp ảnh để đăng lên nhóm hoặc thử thách.` |
| M7 | iPhone, Debug: launch; Tôi → `Thông báo` → `Bật thông báo` → Allow; in SQL, look at Leo's rows; from the web as Becky, poke Leo with the app in the background, then in the foreground on Nhóm; tap a reminder (`select public.evening_reminders()` at any time on dev), a poke, an assigned workout, a cancelled session and a comment. Then the hint line. | No permission prompt at launch. A row `kind apns`, `apns_environment sandbox`. One notification per poke with the web's text; a banner in the foreground while staying on Nhóm; each tap opens the tab of the spec. The hint is shown while on. |
| M8 | iPhone with web and iOS on: Tôi → `Đăng xuất` on iOS; Becky pokes Leo. Sign in again → `Thông báo`. Then reset the permission (delete and reinstall the app), `Bật thông báo` → Don't Allow; open `Thông báo`. | The iPhone app shows nothing; the web device gets the poke; `Bật thông báo` shown after sign-in. After the refusal: `Bạn đã chặn thông báo. Vào Cài đặt của iPhone, …` and no button; after allowing in Settings and coming back, `Bật thông báo` returns. |
| M9 | iPhone: notifications on, delete the app; trigger a poke for that member (web device also on). | The next delivery removes the APNs row (`select … where kind = 'apns'`); the web device still gets it. |
| M10 | After O14: on a member's iPhone (iOS 16.4+), open the public link, install, open; sign in; turn notifications on. | Sign-in screen with `Đăng nhập bằng Google`, then Lịch; the row has `apns_environment production`; a poke arrives. |
| M11 | Install from the link with a Google account outside the group. | Only `Vào nhóm`; no tabs, no group data. |
| M12 | Eight days after installing M10's build, open the app. | It opens on Lịch, still signed in. |
| M13 | Before submitting, on a clean simulator, follow O13's notes exactly; then after Apple's decision, read the review notes. | The demo group's Lịch with a workout today; nothing of the real group. Apple approves, or Q8's fallback O16 runs. |
| M14 | Day 80 after upload: O15 done, new build in TestFlight. Once, let a build expire on a spare device, then open the web app and sign in. | Members can install the new build; with the expired one, the web app shows the member's own Lịch. |

### Commands
- Part 0: `npm test -w @calis/web -- src/shared/ios`; `npm run typecheck`; `VITE_SUPABASE_URL=https://x.supabase.co VITE_SUPABASE_ANON_KEY=k npm run build -w @calis/web && ! grep -rqi capacitor apps/web/dist`; `npm run build:sim -w @calis/ios` after creating a throwaway `apps/web/.env.ios.local` with the same two dummy values and running `npm run sync -w @calis/ios`.
- Part 1: `npm test -w @calis/db -- tests/apns-devices.test.ts tests/apns.test.ts tests/send-push.test.ts tests/challenges-notifications.test.ts`.
- Part 2: `npm test -w @calis/db -- tests/ios-app.test.ts`; `npm run e2e -w @calis/web -- --workers=1 e2e/app-shell.spec.ts`.
- Part 3: `npm test -w @calis/web -- src/app src/shared/api/iosSignIn.test.ts src/shared/signOut.test.tsx src/features/onboarding`.
- Part 4: `npm test -w @calis/web -- src/features/profile`.
- Part 5: `npm test -w @calis/web -- src/shared/keptWork.test.ts src/features/assignments/assign.test.tsx`.
- Part 6: `npm test -w @calis/web -- src/shared/privacy.test.ts`; `npm run icons -w @calis/ios`; `npm run sync -w @calis/ios && npm run build:sim -w @calis/ios` (exit 0).
- Integration: `npm run check`; `npm run e2e -w @calis/web -- --workers=1`; `npm run build:sim -w @calis/ios`. Visual parity is not affected (no web or trial change).

## Risks / Trade-offs

- **R1 APNs over HTTP/2 from the Edge Runtime fails** → M1 on day 1, before Part 1 merges and before any Apple account. Fallback 1: `node:http2` in `sendApns` only. Fallback 2: ask the stakeholder (a relay service needs a decision).
- **R2 Beta App Review rejects** (4.8 Sign in with Apple, 5.1.1(v) deletion, 4.2 web wrapper) → Q8: O16, internal testers, without code change. The design lowers 4.2 risk with bundled assets, native push, a native sign-in sheet, portrait iPhone layout and offline launch.
- **R3 Google challenges the demo account during review** (proposal R4) → O9 prepares the account on two devices with a recovery email; O13's notes say how to answer; M13 rehearses the notes.
- **R4 Version skew**: the iOS app runs the web code of its build for up to 90 days → until the build is replaced, a migration must not drop or rename an RPC, argument or column that build uses. The TL's review checks any migration that touches the `Api` surface; O15 keeps builds fresh.
- **R5 Session storage does not survive a WebContent crash** → M4; Decision 6 fallback changes only `keptWork.ts`.
- **R6 Wrong APNs environment** (a Release build run straight from Xcode on a device registers with the sandbox but reports `production`) → device tests use Debug (M7–M9); TestFlight builds are production by construction. A mismatch only removes that one row (`BadDeviceToken`); the member turns notifications on again.
- **R7 `TooManyProviderTokenUpdates`** → the cached JWT per 30-minute window (Decision 8). Two overlapping runs can sign twice in one window, which stays under Apple's limit.
- **R8 Real first names reach Apple's reviewers** (proposal R5, the stakeholder's choice Q9) → switch the seed's names before any App Store submission.
- **R9 Swift Package Manager fetches Capacitor's Swift packages from GitHub** on the first `build:sim` → a one-time network need; noted in CLAUDE.md quirks.
- **R10 The redirect URL is missing in Supabase** → Supabase sends the sheet to the Site URL and sign-in never completes; M3 catches it, O6 prevents it.
- **R11 Leaderless old demo groups** accumulate (about four a year, ten fake members each) → negligible against 500 MB; they never notify (no devices).

## Migration Plan

1. Merge order: Part 0, then Parts 1–6 in any order, then the integration run, then Part 7.
2. Deploy, each step asked first:
   - O5 (the migration is additive; existing web rows are valid; the old `send-push` keeps working because it never sees an APNs row until an iOS app registers one).
   - Then O8 (new `send-push`; without the `APNS_*` secrets it behaves as today for Web Push).
   - Then O6, O7, O9–O14.
3. Rollback:
   - iOS: expire the build in TestFlight (members use the web).
   - Push: `delete from public.push_subscriptions where kind = 'apns'` and redeploy the previous `send-push`. The added columns and table can stay; they are inert for the web.
   - Demo: leaving the demo groups in place harms nothing. To remove one, delete its fake `auth.users` rows (`%@demo.calis.invalid`) as the project owner, after checking that nothing in the real group references them.
4. Web: the only user-visible web change is `privacy.html`; the Cloudflare Pages deploy is the usual one (asked).
