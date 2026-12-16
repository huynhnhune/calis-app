# FB-2 · Google sign-in and the gate
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 2.1–2.4 · Depends on: none

## Goal
Replace the email-code sign-in with one `Đăng nhập bằng Google` button (PKCE redirect, failure detection) and prove the App gate for signed-out, non-member and member.

## Scenarios (test names, exact)
Test names equal the scenario names. Headers:
- `apps/web/src/app/app.test.tsx` (new): `// spec: membership (Sign in with Google, Access only for members, Joining with a code) — change google-sign-in`
- `apps/web/src/features/onboarding/onboarding.test.tsx`: `// spec: membership (Sign in with Google, Joining with a code)`

In `app.test.tsx`:
- First Google sign-in shows the code entry: `<App />` with `me` → `null`: heading `Vào nhóm`, fields `Mã mời`, `Tên hiển thị`; no `navigation`, no `Lịch`.
- Returning member skips the code entry: `me` → `leo`: tab `Lịch` shown, no `Vào nhóm`; `joinGroup` not called.
- Reload keeps a member signed in: unmount and render a fresh `<App />` with `me` → `leo`: `Lịch` shown, no sign-in button.
- Signed-in non-member sees only the code entry: `me` → `null`: only `Vào nhóm`; none of `Lịch`, `Tập chung`, `Nhóm`, `Tôi`, `Giao bài`.
- Code entry returns after reload: fresh render with `me` → `null` twice: `Vào nhóm` both times.
- Reload after sign-out stays signed out: `me` rejects `not signed in`: button `Đăng nhập bằng Google`, no tabs; also after `location.hash = '#today'` (Back).
- Valid code: `me` → `null`, then `joinGroup` resolves and `me` → `leo`: `Lịch` shown.

In `onboarding.test.tsx` (delete the old test `sends a sign-in code to the email`):
- Sign-in screen offers only Google: `<SignIn />`: button `Đăng nhập bằng Google`; `queryByRole('textbox')` is null; no `Email`, `Mã 6 số`, password label. Click → `signInWithGoogle` called.
- Cancelled Google sign-in stays signed out: (a) `lastSignInFailed` → `true`: message shown, button enabled. (b) `signInWithGoogle` rejects: message shown.
- Expired code: rename the existing `explains an expired invite code` to `Expired code`; also assert both fields keep `LVT-7Q2K` and `Leo`.
- Invalid code shows a Vietnamese message (UI half; FB-1 owns the database half): `joinGroup` rejects `invite code is invalid` → `Mã mời không đúng. Kiểm tra lại giúp mình nhé.`, fields keep their values.
- Code entry needs a code and a name: `Vào nhóm` disabled when empty, when only one is filled, when one is spaces; enabled with both.

## Contract (copied from design.md, only what this FB needs)
### Client API (`apps/web/src/shared/api/types.ts`, interface `Api`)
Remove:
```ts
signIn(email: string): Promise<void>;
verifyCode(email: string, code: string): Promise<void>;
```
Add (in the same place, before `signOut`), and keep `signOut`:
```ts
/** Sends the browser to Google; resolves only if the redirect could not start (then it rejects). */
signInWithGoogle(): Promise<void>;
/** True once after a Google sign-in that was cancelled or failed; clears what it read. */
lastSignInFailed(): Promise<boolean>;
/** Ends this device's session; rejects when the server could not be reached. */
signOut(): Promise<void>;
```
`me()` keeps its signature and meaning: throws `not signed in` without a session, `null` for a signed-in non-member.

### `apps/web/src/shared/api/supabaseApi.ts`
- Client: `createClient(url!, anonKey!, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })`.
- Module constants and helpers (not exported):
  ```ts
  const SIGN_IN_KEY = 'calis.google-sign-in';
  const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description'];
  const redirectTo = () => location.origin + location.pathname;
  function cleanAuthParams(): void // removes AUTH_PARAMS from location.search with history.replaceState(history.state, '', url), keeping the hash; does nothing when none is present
  ```
- Delete `signIn` (`signInWithOtp`) and `verifyCode` (`verifyOtp`). No email path remains in the file.
- Add:
  ```ts
  async signInWithGoogle() {
    sessionStorage.setItem(SIGN_IN_KEY, 'pending');
    const { error } = await db().auth.signInWithOAuth({
      provider: 'google', options: { redirectTo: redirectTo(), queryParams: { prompt: 'select_account' } },
    });
    if (error) { sessionStorage.removeItem(SIGN_IN_KEY); throw new Error(error.message); }
  },
  async lastSignInFailed() {
    const params = new URLSearchParams(location.search);
    const urlError = params.has('error') || params.has('error_description');
    const { data } = await db().auth.getSession();
    const pending = sessionStorage.getItem(SIGN_IN_KEY) === 'pending';
    sessionStorage.removeItem(SIGN_IN_KEY);
    cleanAuthParams();
    return !data.session && (urlError || pending);
  },
  async signOut() {
    sessionStorage.removeItem(SIGN_IN_KEY);
    const { error } = await db().auth.signOut({ scope: 'local' });
    if (error) throw new Error(error.message);
  },
  ```
- `me()`: right after `const id = await uid();` add `sessionStorage.removeItem(SIGN_IN_KEY); cleanAuthParams();`. Nothing else in `me()` changes.

### Other API implementations
- `apps/web/src/shared/api/local/localApi.ts` line `async signIn() {}, async verifyCode() {}, async signOut() {},` becomes `async signInWithGoogle() {}, async lastSignInFailed() { return false; }, async signOut() {},`.
- `apps/web/src/test/fakeApi.ts`: replace `signIn` and `verifyCode` with `signInWithGoogle: vi.fn(async () => undefined), lastSignInFailed: vi.fn(async () => false),`; keep `signOut`.

### Sign-in screen (`SignIn.tsx`, export `SignIn()` with no props; the email-code component is replaced, the doc comment becomes `/** Sign-in: Google only (knowledge/decisions/google-sign-in.md). */`)
```
<div className="screen narrow">
  <h2>Calis Lê Văn Tám</h2>
  <ActionButton type="button" className="btn pri" disabled={start.isPending} onClick={() => start.mutate()}>Đăng nhập bằng Google</ActionButton>
  {failed && <p className="err" role="alert">Đăng nhập Google chưa hoàn tất. Thử lại nhé.</p>}
</div>
```
- `start = useMutation({ mutationFn: () => api.signInWithGoogle(), onError: () => setFailed(true) })`.
- On mount: `useEffect(() => { void api.lastSignInFailed().then((f) => { if (f) setFailed(true); }); }, [])`.
- `pageshow`: `useEffect` adds a `pageshow` listener; when `event.persisted` it calls `start.reset()` and the same `lastSignInFailed()` check; it removes the listener on unmount.
- States: idle (button enabled, no message); redirecting (button disabled); failed (button enabled, the message). No email, code or password field anywhere. No loading or empty state of its own.
- Clicking the button clears `failed` first (`setFailed(false)` before `start.mutate()`).

### Code entry `Vào nhóm` (`JoinGroup.tsx`, not edited by this FB)
Fields, messages and disabled rule are unchanged (`Vào nhóm` disabled when `Mã mời` or `Tên hiển thị` is empty after trim, or while joining). After an invalid, replaced or expired code, the typed code and name stay.

### App gate (`App.tsx`)
`<SignIn onSignedIn={() => me.refetch()} />` → `<SignIn />`. Nothing else changes: `me.isPending` → `Đang tải…`; `me.isError` → sign-in screen only (no tabs, no header brand bar); `me.data === null` → `Vào nhóm` only; a member → tabs, Lịch by default.

### Test setup (`apps/web/src/app/app.test.tsx`)
Mock `../shared/api` with `{ trial: false, configured: true, get api() { return h.api; } }` and `./TrialBar` with `{ TrialWho: () => null }` (keeps PGlite out of jsdom).

## Files
Create: `apps/web/src/app/app.test.tsx`
Edit: `apps/web/src/shared/api/types.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/shared/api/local/localApi.ts`, `apps/web/src/test/fakeApi.ts`, `apps/web/src/features/onboarding/SignIn.tsx`, `apps/web/src/app/App.tsx`, `apps/web/src/features/onboarding/onboarding.test.tsx`
Touch nothing else. In particular do not edit `JoinGroup.tsx`, `ProfileScreen.tsx`, `AssignScreen.tsx` or `assign.test.tsx` (FB-3 owns them; both FBs run in wave 1 and share no file).

## Pattern to follow
- `apps/web/src/features/onboarding/JoinGroup.tsx`: how a screen uses `useMutation`, `ActionButton` and the `err` paragraph; copy the structure for `SignIn.tsx`.
- `apps/web/src/features/profile/profile.test.tsx`: the `vi.mock` / `renderWithQuery` / fake API setup for `app.test.tsx`.
- `apps/web/src/test/fakeApi.ts`: how mocks are declared.

## Steps
1. Update `fakeApi.ts` and `types.ts` only as far as the tests need to compile, write the tests above (names exact; delete `sends a sign-in code to the email`; rename the expired-code test), run them and see the new ones fail. Commit: `test(FB-2): google sign-in screen and gate`
2. Implement `SignIn.tsx`, `App.tsx`, `supabaseApi.ts`, `localApi.ts` as in the contract; run until green; run the type check. Commit: `feat(FB-2): sign in with Google`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/app/app.test.tsx src/features/onboarding/onboarding.test.tsx`
Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`

## Reach (screens for the acceptance lines)
- Sign-in screen: `npm run dev` needs a real Supabase project (manual check M1–M10); trial mode (`npm start`) never shows it. In the QE run, reach it through `app.test.tsx` (`me` rejects `not signed in`); do not look for it in trial mode.
- Code entry `Vào nhóm`: `app.test.tsx` with `me` → `null`.
- Trial regression: `npm start` → http://localhost:5173 → Lịch with tabs, unchanged.

## Acceptance (QE checks each line)
- [ ] The listed tests exist, each named exactly as its scenario, in `app.test.tsx` and `onboarding.test.tsx`; headers as above; the old `sends a sign-in code to the email` test is gone and `explains an expired invite code` is renamed `Expired code`.
- [ ] `test(FB-2)` commit comes before `feat(FB-2)`.
- [ ] `grep -rn "signInWithOtp\|verifyOtp\|verifyCode\|signIn(" apps/web/src` finds nothing.
- [ ] `SignIn.tsx` renders exactly one `button` named `Đăng nhập bằng Google`, no `input`, `textbox` or password field, and the failure text `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` in a `p.err[role=alert]` only after a failure.
- [ ] While `signInWithGoogle` is pending the button is disabled; after a failure it is enabled again; clicking it again hides the message first.
- [ ] `supabaseApi.ts` matches the contract: PKCE options, `prompt: 'select_account'`, `scope: 'local'`, `SIGN_IN_KEY` cleared in `me()` and `signOut()`.
- [ ] `App.tsx` passes no prop to `<SignIn />`; a signed-out render shows no tab and no header brand bar.
- [ ] Trial mode unchanged: `npm start` still shows Lịch with the member picker and no sign-in screen (a quick look at http://localhost:5173 at 360px).
- [ ] `git diff --stat` lists only the files under Files; no comment lines added beyond the allowed doc comments in the contract; no `.skip`, `.only`, `console.log`.
- [ ] Not tested here and not required of this FB: real Google sign-in (manual checks M1–M10 on the dev Supabase project, run by the stakeholder after merge).

## Rules that apply
- Interface text is Vietnamese and exact as in the contract. Reuse `screen narrow`, `btn pri`, `err`, `ActionButton`; no new CSS.
- No business rule in the client; no new dependency; no new environment variable; `apps/web/.env.example` unchanged.
- No secret, no `.env` file, no Google client id in the repo. S1–S5 and O1–O3 are the stakeholder's manual work, not part of this card.
- Trial mode and the prototype do not change (no `[proto]` card, design.md Decision 8).
