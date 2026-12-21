# FB-1 · Foundation: dependencies, Capacitor project, iOS bridge, CI guard
Dev: dev-1 · QE: qe-2 · Wave: 0 (runs first and alone; merged before any other FB starts) · Lane: [ui] (also creates `apps/ios/`, the `[ios]` lane) · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none

## Goal
Add the Capacitor dependencies, the generated iOS project, the build-time-aliased iOS bridge, `subscribeApns` on the API, the test mock and the CI guard, so that Parts 1–6 can import them.

## Scenarios (test names, exact)
These are unit tests of the bridge. They cover the logic half of three scenarios whose screens are owned by other FBs, so each name carries a suffix where the scenario is shared.
- `Tapping a reminder on iOS opens Lịch` (specs/notifications/spec.md) · new
- `Tapping a poke on iOS opens Lịch` (specs/notifications/spec.md) · new
- `Tapping a personal workout on iOS opens Lịch` (specs/notifications/spec.md) · new
- `Tapping a cancelled session on iOS opens Tập chung` (specs/notifications/spec.md) · new
- `Tapping a comment on iOS opens Nhóm` (specs/notifications/spec.md) · new (also asserts `tabHashFor('/#nowhere')` is `#today`)
- `Signing in again on iOS shows Bật thông báo` (specs/notifications/spec.md) · new
- `iOS app does not ask on launch (iosPush)` (specs/notifications/spec.md, unit half; FB-6 owns the screen half) · new
- `Refused permission on iOS saves no device (iosPush)` (specs/notifications/spec.md, unit half; FB-7 owns the screen half) · new
- Support tests (no scenario name, guard the contract): `iosPushState` returns `denied` / `off` / `on` as in the contract; `iosEnablePush` returns `{ token (lower case), environment: 'sandbox' }` on `granted`; `iosRefreshPushToken` returns `null` when the token is unchanged and `{ previous, device }` when it changed; `registrationError` rejects with its message; no `registration` within 15 000 ms rejects `push registration timed out` (use `vi.useFakeTimers`).

## Contract (copied from design.md)
Versions (exact, no `^`):
- `apps/ios/package.json`: `name: "@calis/ios"`, `private: true`, `type: "module"`; `dependencies`: `@capacitor/core` `9.2.0`, `@capacitor/ios` `9.2.0`, `@capacitor/push-notifications` `9.0.2`, `@capacitor/preferences` `9.0.2`; `devDependencies`: `@capacitor/cli` `9.2.0`; `scripts`:
  - `"sync": "npm run build:ios -w @calis/web && cap sync ios"`
  - `"open": "cap open ios"`
  - `"icons": "node scripts/icons.mjs"`
  - `"build:sim": "xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build"`
- `apps/web/package.json` `dependencies`: `@capacitor/core` `9.2.0`, `@capacitor/push-notifications` `9.0.2`, `@capacitor/preferences` `9.0.2`; script `"build:ios": "VITE_IOS=1 tsc -p tsconfig.json && VITE_IOS=1 vite build --mode ios --outDir dist-ios"`.
- `supabase/package.json`: `devDependencies: { "postgres": "4.3.0" }`, `scripts["seed:demo"]: "node scripts/seed-demo.ts"`.
- Root `.gitignore`: add `dist-ios/`.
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
- `apps/ios/ios/` is generated once by `npx cap add ios` (run in `apps/ios` after `npm run build:ios -w @calis/web`) and then committed, without the paths in its own `.gitignore` (`App/App/public`, `App/App/capacitor.config.json`, …). Do not edit the generated files in this FB.

Bridge (`apps/web/src/shared/ios/`), exactly as below.

`types.ts`
```ts
export type ApnsEnvironment = 'sandbox' | 'production';
export type IosPushState = 'denied' | 'off' | 'on';
export interface ApnsDevice { token: string; environment: ApnsEnvironment }
export interface AuthStorage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> }
```
`calisNative.ts`: `export const CalisNative = registerPlugin<{ webAuth(o: { url: string; callbackScheme: string }): Promise<{ url: string }>; info(): Promise<{ apnsEnvironment: ApnsEnvironment }> }>('CalisNative');` (`registerPlugin` from `@capacitor/core`).

`iosPush.ts` (imports `PushNotifications` from `@capacitor/push-notifications`, `Preferences` from `@capacitor/preferences`, `CalisNative`):
- `iosPushState(): Promise<IosPushState>`. `checkPermissions().receive`: `denied` → `'denied'`; `granted` and a stored token → `'on'`; else `'off'`.
- `iosEnablePush(): Promise<ApnsDevice | null>`. `requestPermissions()`; if `receive !== 'granted'`, return `null` without registering. Otherwise return `deviceToken()`.
- `deviceToken()` (not exported): add `registration` and `registrationError` listeners, then call `PushNotifications.register()`. Resolve with the token from the first `registration`; reject `new Error(e.error)` on `registrationError`, or `new Error('push registration timed out')` after 15 000 ms. Remove both listeners either way. Return `{ token: value.toLowerCase(), environment: (await CalisNative.info()).apnsEnvironment }`.
- `iosPushToken(): Promise<string | null>`, `iosRememberPushToken(token: string): Promise<void>`, `iosForgetPushToken(): Promise<void>`: Preferences key `calis.apnsToken`.
- `iosRefreshPushToken(): Promise<{ previous: string; device: ApnsDevice } | null>`: return `null` when no token is stored or the permission is not `granted`; it never calls `requestPermissions`. Otherwise call `deviceToken()`; return `null` if the token is unchanged, else `{ previous, device }`.
- `onIosNotificationTap(go: (url: string) => void): void`: `PushNotifications.addListener('pushNotificationActionPerformed', (a) => go(typeof a.notification.data?.url === 'string' ? a.notification.data.url : '/'))`.

`notificationTap.ts`: `export function tabHashFor(url: string): string`. Take the part after `#` up to the first `/`. If it is one of `today`, `schedule`, `group`, `me`, `assign`, return `#<it>`; otherwise `#today`.

`iosBridge.ts` (the only module other code imports):
```ts
export const isIosApp: boolean = true;
export const IOS_REDIRECT = 'calislvt://auth-callback';
export const iosAuthStorage: AuthStorage | undefined = { /* Preferences.get/set/remove */ };
export async function iosWebAuth(url: string): Promise<string>;   // (await CalisNative.webAuth({ url, callbackScheme: 'calislvt' })).url
export { iosPushState, iosEnablePush, iosPushToken, iosRememberPushToken, iosForgetPushToken, iosRefreshPushToken, onIosNotificationTap } from './iosPush';
export type { ApnsDevice, ApnsEnvironment, IosPushState } from './types';
```
`disabled.ts`: the same exports with the same types. `isIosApp: boolean = false`, `IOS_REDIRECT = ''`, `iosAuthStorage = undefined`, `iosPushToken` resolves `null`, `iosRefreshPushToken` resolves `null`, `onIosNotificationTap` does nothing, every other function rejects `new Error('iOS app only')`. It imports nothing from `@capacitor/*`.

`apps/web/vite.config.ts`:
- `const ios = (process.env.VITE_IOS ?? loadEnv(mode, process.cwd(), 'VITE_').VITE_IOS) === '1';`
- `trial && ios` → `throw new Error('VITE_IOS and VITE_LOCAL_DB cannot both be set')`.
- `ios` and no `apps/web/.env.ios.local` (`existsSync(new URL('.env.ios.local', import.meta.url))`) → `throw new Error('apps/web/.env.ios.local is missing (production VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)')`.
- Add the alias `{ find: /^(.*)\/ios\/iosBridge$/, replacement: fileURLToPath(new URL('src/shared/ios/disabled.ts', import.meta.url)) }` unless `ios`.

API (`apps/web/src/shared/api/types.ts`, interface `Api`), add after `unsubscribePush`:
```ts
  /** Saves this iPhone's APNs device token for the signed-in member (iOS app). */
  subscribeApns(token: string, environment: 'sandbox' | 'production'): Promise<void>;
```
- `supabaseApi.ts` and `local/localApi.ts`: `async subscribeApns(token, environment) { await rpc('subscribe_apns', { p_token: token, p_environment: environment }); }`.
- `test/fakeApi.ts`: `subscribeApns: vi.fn(async () => undefined),`.

`apps/web/src/test/iosBridgeMock.ts` (new):
- `export const iosBridge` is a mutable object with every `iosBridge.ts` export: `isIosApp`, `IOS_REDIRECT: 'calislvt://auth-callback'`, `iosAuthStorage: undefined`, and a `vi.fn()` for each function.
- `export function resetIosBridge(ios: boolean)` sets `isIosApp` and the defaults: `iosPushState` → `'off'`, `iosEnablePush` → `null`, `iosPushToken` → `null`, `iosRefreshPushToken` → `null`; `iosRememberPushToken` and `iosForgetPushToken` → `undefined`; `iosWebAuth` → rejects `sign-in cancelled`; `onIosNotificationTap` → `undefined`.
- Usage in a test file: `vi.mock('<rel>/shared/ios/iosBridge', async () => (await import('<rel>/test/iosBridgeMock')).iosBridge);`.

CI: `.github/workflows/ci.yml`, after `npm run build -w @calis/web`, add `- run: "! grep -rqi 'capacitor' apps/web/dist"` with the comment `# The iOS bridge must never reach the web build (knowledge/decisions/ios-shell.md).`

## Files
Create:
- `apps/ios/package.json`, `apps/ios/capacitor.config.ts`, `apps/ios/ios/**` (generated by `npx cap add ios`)
- `apps/web/src/shared/ios/types.ts`, `calisNative.ts`, `iosPush.ts`, `notificationTap.ts`, `iosBridge.ts`, `disabled.ts`
- `apps/web/src/shared/ios/iosPush.test.ts`, `apps/web/src/shared/ios/notificationTap.test.ts`
- `apps/web/src/test/iosBridgeMock.ts`
Edit:
- `apps/web/package.json`, `supabase/package.json`, `package-lock.json` (by `npm install`), `.gitignore`
- `apps/web/vite.config.ts`
- `apps/web/src/shared/api/types.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/shared/api/local/localApi.ts`, `apps/web/src/test/fakeApi.ts` (add `subscribeApns` after `unsubscribePush` in each; nothing else)
- `.github/workflows/ci.yml`

Touch nothing else.

## Pattern to follow
- `apps/web/src/shared/api/local/disabled.ts` and the trial alias in `apps/web/vite.config.ts`: copy how the alias is declared and how the disabled module mirrors the real exports.
- `apps/web/src/test/fakeApi.ts`: how `vi.fn` defaults are written.
- `supabase/functions/send-push/deliver.ts` `messageFor`: the notification tests read the url from it.

## Test setup
- `notificationTap.test.ts`: no mocks. Import `messageFor` from `../../../../../supabase/functions/send-push/deliver`. Header: `// spec: notifications (Tapping a notification on the iOS app) — change ios-app-testflight`. Cases: `tabHashFor(messageFor({ kind: 'reminder', payload: {} }).url)` → `#today`; `poke` → `#today`; `assigned` → `#today`; `session_cancelled` (payload `{ reason: 'Trời mưa' }`) → `#schedule`; `comment` → `#group`; `tabHashFor('/#nowhere')` → `#today`.
- `iosPush.test.ts`: header `// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications) — change ios-app-testflight`. `vi.mock` three modules:
  - `@capacitor/push-notifications` → `PushNotifications.{ checkPermissions, requestPermissions, register, addListener }` as `vi.fn`; `addListener` records the callback by event name and returns `Promise<{ remove: vi.fn() }>`; a helper in the test fires `registration` with `{ value: 'AB12…' }` (upper case, 64 hex) after `register` is called.
  - `@capacitor/preferences` → `Preferences.{ get, set, remove }` over a `Map` (`get` returns `{ value }`).
  - `./calisNative` → `CalisNative.info` resolves `{ apnsEnvironment: 'sandbox' }`.
  - Reset the map and every mock in `beforeEach`.
- Scenario checks:
  - `iOS app does not ask on launch (iosPush)`: token stored + `checkPermissions` → `granted` → `iosRefreshPushToken()` calls `register`, never `requestPermissions`; with no stored token it returns `null` and calls neither.
  - `Refused permission on iOS saves no device (iosPush)`: `requestPermissions` → `denied` → `iosEnablePush()` is `null` and `register` was not called.
  - `Signing in again on iOS shows Bật thông báo`: permission `granted`, token stored → `iosPushState()` is `'on'`; after `iosForgetPushToken()` it is `'off'`.

## Steps
1. Create the two test files first (they import modules that do not exist yet); run `npm test -w @calis/web -- src/shared/ios` and see them fail. Commit: `test(FB-1): iOS bridge unit tests`
2. `export PATH=/usr/local/bin:$PATH`. Edit the three `package.json` files and `.gitignore`, run `npm install` at the repo root (updates `package-lock.json`). Create `apps/web/src/shared/ios/*`, the mock, the vite change, `subscribeApns`, and the CI line. Then:
   - create a throwaway `apps/web/.env.ios.local` with `VITE_SUPABASE_URL=https://x.supabase.co` and `VITE_SUPABASE_ANON_KEY=k` (it is git-ignored through `*.local`; check with `git check-ignore apps/web/.env.ios.local` and do not commit it);
   - `npm run build:ios -w @calis/web`, then in `apps/ios` run `npx cap add ios`; confirm `apps/ios/ios/App/App.xcodeproj` exists and `git status` shows no `public/` or `capacitor.config.json` files under `apps/ios/ios/App/App/`.
   - Implement until the tests are green; run the type check and the commands below. Commit: `feat(FB-1): Capacitor project, iOS bridge, subscribeApns, CI guard`

## Commands
Test: `npm test -w @calis/web -- src/shared/ios` · Type check: `npm run typecheck`
Also run, once (all must pass):
- `VITE_SUPABASE_URL=https://x.supabase.co VITE_SUPABASE_ANON_KEY=k npm run build -w @calis/web && ! grep -rqi capacitor apps/web/dist`
- `npm run sync -w @calis/ios && npm run build:sim -w @calis/ios` (the first run fetches Swift packages from GitHub and can take minutes; it needs the network)

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/web -- src/shared/ios` is green; test names are exactly the scenario names above; each file has its `// spec:` header.
- [ ] `npm run typecheck` is green.
- [ ] The web build has no Capacitor: `VITE_SUPABASE_URL=https://x.supabase.co VITE_SUPABASE_ANON_KEY=k npm run build -w @calis/web && ! grep -rqi capacitor apps/web/dist` exits 0.
- [ ] `grep -n "capacitor" .github/workflows/ci.yml` shows the guard line after the `npm run build -w @calis/web` step, with the comment.
- [ ] `build:ios` produces `apps/web/dist-ios/index.html`; `git check-ignore apps/web/dist-ios` prints the path.
- [ ] `apps/web/package.json`, `apps/ios/package.json` and `supabase/package.json` carry the exact versions above (no `^`); `package-lock.json` changed.
- [ ] `apps/ios/ios/App/App.xcodeproj/project.pbxproj` exists; `git ls-files apps/ios/ios/App/App | grep -E "/public/|capacitor.config.json"` prints nothing; no generated file was edited (compare with the output of `cap add`).
- [ ] `apps/web/.env.ios.local` is not in `git status` as tracked or staged.
- [ ] `grep -rn "subscribeApns" apps/web/src` shows exactly `types.ts`, `supabaseApi.ts`, `localApi.ts`, `fakeApi.ts` and the contract lines only.
- [ ] `npm run build:sim -w @calis/ios` exits 0 after `npm run sync -w @calis/ios`.
- [ ] Web unchanged: `npm test -w @calis/web` (the QE runs the whole web suite once here, machine quiet) has no new failure.
- [ ] `git diff --stat` for the FB lists only the files under Files.

## Rules that apply
- Business rules live in the database; this FB adds no business rule.
- The only module web code imports for iOS is `iosBridge.ts`; the web build aliases it away.
- Do not add comments beyond the two the contract shows (the doc comment on `subscribeApns` and the CI comment).
- Manual checks: none owned. M1–M2 are stakeholder-gated (see tasks.md).
