# FB-7 · Notification settings on iOS
Dev: dev-3 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 7.1, 7.2, 7.3, 7.4 · Depends on: FB-1

## Goal
Make Tôi → `Thông báo` work on the iOS app: turn on through the native permission, turn off, show a Settings pointer when blocked and the web-duplicate hint, while the web branch is unchanged.

## Scenarios (test names, exact)
In `apps/web/src/features/profile/notifications.test.tsx`, `describe('iOS app')` (new tests):
- `Turn notifications on in the iOS app` (specs/notifications/spec.md) · new (screen half; FB-2 has the database half in its own file)
- `Refused permission on iOS saves no device` · new (screen half; FB-1 has the iosPush unit half)
- `Blocked notifications on iOS point to Settings` · new
- `iOS app shows the button, not the Home Screen hint` · new
- `Turning off on iOS keeps the web device` · new (screen half; FB-2 has the database half)
- `iOS notifications on shows the web hint` · new
- `iOS notifications off shows no web hint` · new
- Existing web tests (`No permission`, `Turn notifications on`, `Turn notifications off`, `iPhone app not on the Home Screen`) must stay green unchanged.

## Contract (copied from design.md)
**Tôi → `Thông báo` (`NotificationSettings.tsx`):**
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
- The web branch (`isIosApp` false) behaves exactly as today.

Already available from FB-1 (merged): `iosPushState`, `iosEnablePush`, `iosPushToken`, `iosRememberPushToken`, `iosForgetPushToken` in `apps/web/src/shared/ios/iosBridge.ts`; `apps/web/src/test/iosBridgeMock.ts`; `api.subscribeApns`.

## Files
Edit: `apps/web/src/features/profile/NotificationSettings.tsx`, `apps/web/src/features/profile/notifications.test.tsx` · Create: none · Touch nothing else.

## Pattern to follow
- `NotificationSettings.tsx` itself: keep the web branch's structure; add the iOS branch beside it. Read how `pushState`, the mutation, `done` and `VALUE` work first.
- `apps/web/src/features/profile/notifications.test.tsx`: the existing tests for the web states.

## Test setup
- Add the `iosBridge` mock: `vi.mock('../../shared/ios/iosBridge', async () => (await import('../../test/iosBridgeMock')).iosBridge);`; `resetIosBridge(false)` in the existing `beforeEach`.
- New `describe('iOS app')` with `resetIosBridge(true)` in its `beforeEach`. It renders `<ProfileScreen />`, whose tree also reads `isIosApp`, `iosPushToken` and `iosForgetPushToken` (via `useSignOut`); the mock defaults cover them.
- Add a header line to the file naming the new requirements and tests.
- Test bodies:
  - `Turn notifications on in the iOS app`: `iosPushState` → `'off'` first then `'on'`; open `Thông báo`, click `Bật thông báo`; `iosEnablePush` → `{ token: 'ab'.repeat(32), environment: 'sandbox' }` → `api.subscribeApns` called with them, then `iosRememberPushToken` with the token (check order).
  - `Refused permission on iOS saves no device`: `iosEnablePush` → `null`; `subscribeApns` and `iosRememberPushToken` not called.
  - `Blocked notifications on iOS point to Settings`: state `denied`: the exact sentence, no `Bật thông báo` button, row value `Bị chặn`.
  - `iOS app shows the button, not the Home Screen hint`: state `off`: `Bật thông báo` shown; no text `Thêm vào MH chính`; the web `pushState` not called (spy on the module as the existing tests do).
  - `Turning off on iOS keeps the web device`: state `on`, `iosPushToken` → `'ab…'`; click `Tắt thông báo` → `api.unsubscribePush('ab…')` then `iosForgetPushToken`.
  - `iOS notifications on shows the web hint`: state `on`: the exact hint text.
  - `iOS notifications off shows no web hint`: state `off`: `queryByText(/^Nếu đã bật thông báo ở bản web/)` is null.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-7): iOS notification settings tests`
2. Implement until green; run the type check. Commit: `feat(FB-7): iOS notification settings`

## Commands
Test: `npm test -w @calis/web -- src/features/profile` · Type check: `npm run typecheck`

## Reach
The iOS branch cannot be reached in a browser. The web branch, to confirm unchanged: `npm start` → tab `Tôi` → row `Thông báo` (trial mode shows the web states).

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/web -- src/features/profile` is green; the seven scenario names appear exactly as test names inside `describe('iOS app')`; the old tests are untouched (`git diff … | grep '^-'` shows no removed assertion).
- [ ] The three iOS texts are exactly: `Thiết bị này đang nhận thông báo.`, `Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.`, `Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.` (grep the source).
- [ ] The token is remembered only after `subscribeApns` resolves (read the code: `iosRememberPushToken` after the `await`).
- [ ] With `isIosApp` false the queryFn is `pushState()` and `refetchOnWindowFocus` is `true` (read the code).
- [ ] The hint paragraph uses `className="small muted"` and the blocked paragraph `className="small"`; there is no new CSS file or style.
- [ ] Web in a browser (qe-2), `npm start` → Tôi → `Thông báo`: the row and body look as before at 360px and 768px, light and dark (no new iOS text shows).
- [ ] `git diff --stat` lists only the two files under Files.

## Rules that apply
- `docs/ui-spec.md`: reuse the existing row, `small` and `muted` classes; add no new visual.
- No business rule in the client: the client forwards the token; the database validates it.
- Manual checks not owned by you: M7 (push on a real iPhone), M8 (denied flow).
