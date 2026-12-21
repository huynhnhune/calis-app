# FB-6 · Sign-in, sign-out, notification taps and launch on iOS
Dev: dev-2 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 6.1, 6.2, 6.3, 6.4 · Depends on: FB-1

## Goal
Make the web code sign in with the Google sheet on iOS, sign out removing this iPhone's device first, open the right tab on a notification tap and refresh the device token on launch, while the web behaves exactly as before.

## Scenarios (test names, exact)
`apps/web/src/app/ios.test.tsx` (new):
- `Stranger with the link sees only the code entry` (specs/ios-app/spec.md) · new (UI half; the database half exists in google-sign-in)
- `iOS sign-in screen offers only Google` · new
- `Member who joined on the web goes straight in on iOS` · new
- `First sign-in on iOS shows the code entry` · new
- `Cancelled Google sign-in on iOS stays signed out` · new (UI half)
- `Reopening the iOS app keeps a member signed in` · new
- `Member on iOS has no Giao bài tab` · new
- `Leader on iOS sees Giao bài` · new
- `iOS app does not ask on launch` (specs/notifications/spec.md) · new (screen half; FB-1 has the iosPush unit half)

`apps/web/src/shared/api/iosSignIn.test.ts` (new):
- `Cancelled Google sign-in on iOS stays signed out` · new (unit half, same name, different file)

`apps/web/src/shared/signOut.test.tsx` (edit; the new tests sit in `describe('iOS app')`):
- `Member signs out on the iOS app` (specs/ios-app/spec.md) · new
- `Sign-out on iOS stops that iPhone's notifications` (specs/notifications/spec.md) · new
- `Web sign-out still keeps notifications` (specs/ios-app/spec.md) · new (isIosApp false; sits with the existing web tests)

`apps/web/src/app/app.test.tsx` (edit):
- `Web sign-in unchanged after the iOS app` (specs/ios-app/spec.md) · new

Not tested here (manual, listed in tasks.md): `Signing out on iOS keeps the web signed in` (M3), `Day completed on iOS shows on the web` (M5).

## Contract (copied from design.md)
**`supabaseApi.ts`:**
- `createClient(url, anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isIosApp, ...(isIosApp ? { storage: iosAuthStorage } : {}) } })`.
- `signInWithGoogle()`, when `isIosApp`: `signInWithOAuth({ provider: 'google', options: { redirectTo: IOS_REDIRECT /* 'calislvt://auth-callback' */, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } })`, open `data.url` with `iosWebAuth(url)`, read `code` from the callback URL's query, call `exchangeCodeForSession(code)`. Then:
  - No `data.url` → throw `error?.message ?? 'sign-in could not start'`.
  - No `code` in the callback → throw `new Error(params.get('error_description') ?? 'sign-in failed')`.
  - An `exchangeCodeForSession` error → throw its message.
  - Cancelling the sheet rejects from `iosWebAuth` (let it propagate; `exchangeCodeForSession` is not called).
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
Failure text (existing): `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.`; if `unsubscribePush` rejects, `signOut` is not called and the member stays signed in with the token kept.

**`main.tsx`**: replace the service-worker line with
```ts
if (isIosApp) onIosNotificationTap((url) => { location.hash = tabHashFor(url); });
else if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);
```
(import `isIosApp`, `onIosNotificationTap` from the bridge and `tabHashFor` from `../shared/ios/notificationTap`; the listener is added before React renders.)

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

**Sign-in screen (iOS):** loading → button disabled while the sheet is open. Failure or cancel → `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` Success → the `me` query refetches; then Lịch for a member, `Vào nhóm` (with `Mã mời` and `Tên hiển thị`) for a new account. The iOS sign-in screen offers only the button `Đăng nhập bằng Google`: no text field, no password field.
**Sign-out:** disabled while running; with an unsaved workout the existing `Bỏ thay đổi?` dialog asks first (FB-8 tests this).
**Tabs on iOS:** `Lịch`, `Tập chung`, `Nhóm`, `Tôi`; `Giao bài` only for the leader.

Already available from FB-1 (merged): `apps/web/src/shared/ios/*`, `apps/web/src/test/iosBridgeMock.ts` (`iosBridge`, `resetIosBridge`), `api.subscribeApns`, `fakeApi.subscribeApns`.

## Files
Create: `apps/web/src/app/ios.test.tsx`, `apps/web/src/shared/api/iosSignIn.test.ts`
Edit: `apps/web/src/shared/api/supabaseApi.ts` (client options and iOS `signInWithGoogle` only), `apps/web/src/features/onboarding/SignIn.tsx`, `apps/web/src/shared/useSignOut.ts`, `apps/web/src/app/main.tsx`, `apps/web/src/app/App.tsx`, `apps/web/src/shared/signOut.test.tsx`, `apps/web/src/app/app.test.tsx`
Touch nothing else.

## Pattern to follow
- `apps/web/src/app/app.test.tsx`: how `App` is rendered with a fake API, how `me` is stubbed, the `../shared/api` mock. `ios.test.tsx` imitates it.
- `apps/web/src/shared/signOut.test.tsx`: the existing sign-out tests and the confirm flow.
- `apps/web/src/features/onboarding/onboarding.test.tsx`: how the sign-in and `Vào nhóm` screens are asserted.

## Test setup
- `ios.test.tsx`, header `// spec: ios-app (Sign in on the iOS app with Google, Same group data and rules on the iOS app, Install the iOS app from a public TestFlight link); notifications (Opt-in on the iOS app) — change ios-app-testflight`. Mocks:
  - `../shared/api` → `{ trial: false, configured: true, get api() { return h.api; } }` (as `app.test.tsx` does)
  - `./TrialBar` → `{ TrialWho: () => null }`
  - `../shared/ios/iosBridge` → `(await import('../test/iosBridgeMock')).iosBridge`, with `resetIosBridge(true)` in `beforeEach`.
  - The rendered tree reads `isIosApp`, `iosRefreshPushToken`, `iosPushState`, `iosPushToken`, `iosForgetPushToken`, `iosEnablePush`, `iosRememberPushToken` and `api.me`, `api.signInWithGoogle`, `api.planOverview`; all are in the mock/fake API defaults.
  - Test bodies: `Stranger with the link sees only the code entry`: `me` → `null`: `Vào nhóm`, `Mã mời`, `Tên hiển thị` shown, none of the tab names. `iOS sign-in screen offers only Google`: `me` rejects `not signed in`: button `Đăng nhập bằng Google`; `queryByRole('textbox')` is null; no password field. `Member who joined on the web goes straight in on iOS`: `me` rejects, click the button → `signInWithGoogle` resolves and `me` → `leo`: tab `Lịch` shown, no `Vào nhóm`. `First sign-in on iOS shows the code entry`: same with `me` → `null`. `Cancelled Google sign-in on iOS stays signed out`: `signInWithGoogle` rejects `sign-in cancelled` → `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` and the button is enabled. `Reopening the iOS app keeps a member signed in`: unmount, fresh `<App />` with `me` → `leo`: `Lịch`, no sign-in button. `Member on iOS has no Giao bài tab`: `me` → `leo`: tabs `Lịch`, `Tập chung`, `Nhóm`, `Tôi`; no `Giao bài`. `Leader on iOS sees Giao bài`: `me` → `phi`. `iOS app does not ask on launch`: `<App />` as Leo → `iosEnablePush` not called.
- `iosSignIn.test.ts`, header `// spec: ios-app (Sign in on the iOS app with Google) — change ios-app-testflight`:
  - `vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co')` and `vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k')` before `await import('./supabaseApi')`.
  - Mock `@supabase/supabase-js` → `{ createClient: vi.fn(() => client) }`, where `client.auth` has `signInWithOAuth`, `exchangeCodeForSession`, `getSession` and `signOut` as `vi.fn`s.
  - Mock `../ios/iosBridge` → `iosBridgeMock`, with `isIosApp = true` and `iosAuthStorage` set to a sentinel object before the import.
  - Test `Cancelled Google sign-in on iOS stays signed out`: `iosWebAuth` rejects → `signInWithGoogle` rejects, `exchangeCodeForSession` not called; callback `calislvt://auth-callback?error=access_denied&error_description=x` → rejects `x`; callback with `?code=abc` → `exchangeCodeForSession('abc')`. Also: `signInWithOAuth` called with `redirectTo: 'calislvt://auth-callback'`, `skipBrowserRedirect: true`; `createClient` got `detectSessionInUrl: false` and the sentinel `storage`.
- `signOut.test.tsx`: add the `iosBridge` mock (`./ios/iosBridge`); `resetIosBridge(false)` in the existing `beforeEach`; a new `describe('iOS app')` with `resetIosBridge(true)`.
  - `Member signs out on the iOS app`: click `Đăng xuất` → `signOut` called once; `Gate` shows `Đã đăng xuất`.
  - `Sign-out on iOS stops that iPhone's notifications`: `iosPushToken` → `'ab…'`: `Đăng xuất` → `unsubscribePush('ab…')`, then `iosForgetPushToken`, then `signOut` (order checked with `mock.invocationCallOrder`). `unsubscribePush` rejects → `signOut` not called, text `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.`
  - `Web sign-out still keeps notifications` (outside the iOS describe, `isIosApp` false): `Đăng xuất` → `signOut` called, `unsubscribePush` and `iosPushToken` not called.
- `app.test.tsx`: add the `iosBridge` mock with `resetIosBridge(false)` in `beforeEach`; new test `Web sign-in unchanged after the iOS app`: as `Returning member skips the code entry`, and `iosRefreshPushToken` not called. Add a header line naming the requirement and test.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-6): iOS sign-in, sign-out and launch tests`
2. Implement until green; run the type check. Commit: `feat(FB-6): iOS sign-in, sign-out, taps and launch`

## Commands
Test: `npm test -w @calis/web -- src/app src/shared/api/iosSignIn.test.ts src/shared/signOut.test.tsx src/features/onboarding` · Type check: `npm run typecheck`

## Reach
The iOS branches cannot be reached in a browser (the alias makes `isIosApp` false). Web paths to confirm unchanged: `npm start` → Tôi → `Đăng xuất` returns to the sign-in or `Đã đăng xuất` view as before.

## Acceptance (QE checks each line)
- [ ] The command above is green; every scenario name listed appears exactly as a test name; each new file has its `// spec:` header; edited files carry a header line for the new tests.
- [ ] `git diff change/ios-app-testflight...HEAD -- apps/web/src/shared/api/supabaseApi.ts` shows the web branch of `signInWithGoogle` unchanged (only additions inside an `isIosApp` branch and the `createClient` options).
- [ ] `useSignOut.ts` calls `unsubscribePush` before `signOut` only when `isIosApp` and a token exists (read the code).
- [ ] `main.tsx`: the service-worker registration still runs when `isIosApp` is false.
- [ ] `App.tsx`: the effect returns at once when `isIosApp` is false (the `Web sign-in unchanged after the iOS app` test proves `iosRefreshPushToken` is not called).
- [ ] The whole web suite still passes: `npm test -w @calis/web` (run once, machine quiet).
- [ ] Trial mode in a browser: `npm start`, sign-in-free trial opens Lịch; Tôi → `Đăng xuất` works as before.
- [ ] `git diff --stat` lists only files under Files.

## Rules that apply
- No business rule in the client: the iOS code only moves tokens and sessions.
- The text `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` and `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.` already exist in the code; do not retype them differently.
- Manual checks not owned by you: M3 (sign-in on a simulator), M5, M7–M8, M10–M12 (stakeholder/TL at integration).
