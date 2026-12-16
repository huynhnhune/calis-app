## Context

See `proposal.md` (Why) and `specs/membership/spec.md` (27 scenarios). What exists today:

- `apps/web/src/features/onboarding/SignIn.tsx` asks for an email, calls `api.signIn(email)` (`signInWithOtp`) and `api.verifyCode(email, code)` (`verifyOtp`). Nothing sends email, so nobody can sign in.
- `apps/web/src/app/App.tsx` gates on `useMe()` (`['me']` query): `me.isError` → `<SignIn>`, `me.data === null` → `<JoinGroup>`, otherwise the tabs. `supabaseApi.me()` throws `not signed in` when `auth.getUser()` has no user, and returns `null` for a signed-in person without a membership. This gate stays.
- `supabase/migrations/20261128000100_membership.sql`: `join_group(p_code, p_display_name)` already rejects a caller without `auth.uid()` (`sign in first`, 42501), rejects revoked or unknown codes (`invite code is invalid`) and expired ones (`invite code has expired`), and adds the caller at `member`/`base` with `on conflict do nothing`. It does not care how the person signed in. Every group table's read policy is `group_id = my_group()` (or `id = auth.uid() or group_of(id) = my_group()` for profiles); `my_group()` is null for a non-member and for a request without a token, so both read nothing. **No RLS change is needed**; this change adds tests that prove it.
- `bootstrap_group(name, leader, display_name)` is owner-only and creates a group with its first leader. A unique index keeps one leader per group. There is no way to give an existing group a different leader account.
- The unsaved `Bài mới` / `Sửa bài` lives in a module-level `WeakMap<QueryClient, Kept>` inside `AssignScreen.tsx`, written by an effect of `AssignPanel`. `ProfileScreen` cannot see it today.
- Supabase Auth links identities that share an email (see Decision 5). The Supabase projects are not connected from this repo yet (no `apps/web/.env.local`, `dev-environments.md` still draft); whether a group already exists in them is unknown, so the leader step covers both cases.
- Trial mode (`VITE_LOCAL_DB=1`, PGlite) has no Supabase Auth and always returns a member from `me()`.

## Goals / Non-Goals

**Goals:**
- One Google button in, PKCE redirect flow, session kept across reload and reopen, sign-out on Tôi and on `Vào nhóm`.
- A sign-out that drops every piece of group data held in memory (query cache, kept draft) and asks first when the leader has an unsaved workout.
- A one-time, owner-only database step that makes Phi Le's Google account the single leader, with no email linking.
- A setup procedure for the Google and Supabase consoles that the stakeholder can follow, with no secret in the repo.

**Non-Goals:**
- Any change to trial mode, its member picker, the prototype or the demo (trial mode shows no `Đăng xuất`, see Decision 8).
- Removing the old leader account from the group, unsubscribing push on sign-out, offline sign-in.
- Shortening Supabase's access-token lifetime.

## Decisions

### 1. PKCE redirect flow, not the implicit flow or a popup
`createClient(url, anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })`. Google returns to the app with `?code=…` in the query string; supabase-js exchanges it while it initialises, and every `auth.*` call waits for that. The implicit flow returns tokens in the URL hash, which the app uses for tabs (`#today`, `#assign/<day>`), and leaves tokens in history. A popup is blocked on phones and breaks in a home-screen PWA. **Rejected:** implicit flow, popup, Google One Tap (needs the Google script and a nonce, a new dependency).

### 2. `redirectTo` is computed at run time from the page's address
`redirectTo = location.origin + location.pathname` (the hash and query are dropped). It is `http://localhost:5173/` in dev and the Cloudflare Pages address in prod, with no environment variable. Supabase only accepts it if it is on the project's Redirect URL list (manual setting S5). **Rejected:** a `VITE_SITE_URL` variable (one more value to keep in step with the console, and wrong on a preview deploy).

### 3. A failed or cancelled sign-in is detected with a pending flag
Before redirecting, `signInWithGoogle()` writes `sessionStorage['calis.google-sign-in'] = 'pending'`. When the sign-in screen mounts (and when the page is restored from the back-forward cache), `lastSignInFailed()` reports a failure if there is no session and either the flag is set or the URL has `error` / `error_description`; it then clears the flag and the auth parameters. This covers Google's `access_denied` redirect, an exchange error, and the browser's Back button from Google's page (which returns with no parameter at all). `me()` clears the flag and the `code` parameter once a user is found; `signOut()` clears the flag. **Rejected:** reading only the URL error (misses Back), `onAuthStateChange` events (no event for a cancelled sign-in).

### 4. Sign-out ends this device's session and resets the client
`api.signOut()` calls `auth.signOut({ scope: 'local' })` and throws on an error. `scope: 'local'` revokes only this device's refresh token, so signing out on a laptop does not sign Leo out on his phone. After success, `useSignOut` forgets the kept workout, removes every query except `['me']`, drops the hash with `history.replaceState`, and resets `['me']`; `me()` then throws `not signed in` and `App` shows the sign-in screen. **Rejected:** `scope: 'global'` (signs out every device, not asked for); `location.reload()` (works, but cannot be tested in jsdom and flashes); `queryClient.clear()` (mounted observers are not told and keep stale data).

### 5. No linking by email: prevent the case, do not fight Supabase
Recorded in [`knowledge/decisions/google-account-linking.md`](../../../knowledge/decisions/google-account-linking.md) (stable; a technical decision that carries out the stakeholder's "no linking"). Supabase automatically links a new OAuth identity to an existing user with the same email and offers no setting to stop it. The design removes every candidate: the Email provider is turned off (S4), and before the first Google sign-in a one-time SQL step (O2) gives every account without a Google identity a retired, unique address. The scenario `Same email does not link accounts` is then true in every project that followed the setup, and manual check M7 proves it on the dev project. **Rejected:** accept the link (against the stakeholder's decision); a trigger on `auth.identities` that refuses the link (the person cannot sign in at all, and Supabase restricts `auth` schema changes); delete the old accounts (fails on the rows they authored, and drops history).

### 6. The leader step is a new owner-only function, `hand_over_leader`
For a project with no group, the step stays `bootstrap_group` with the Google account's id (as today). For a project whose group already has a leader, `hand_over_leader(p_group, p_new_leader, p_display_name)` demotes the current leader to `member` and makes the Google account the leader in one transaction, so the group keeps exactly one leader. The old account keeps its membership, profile and rows (history is never rewritten; removing a member is out of scope). **Rejected:** editing `memberships` by hand in the SQL editor (two statements in the wrong order hit the unique leader index, and nothing tests it); moving the old account's rows to the new id (that is account merging, out of scope).

### 7. The unsaved-workout store moves to `shared/keptWork.ts`
`AssignScreen` keeps writing its own state, but through `keepWork(qc, entry)`, whose entry also carries `unsaved: { isEdit, text } | null`, the exact question the editor would ask. `ProfileScreen` reads it with `unsavedWorkout(qc, me.id)` and sign-out calls `forgetWork(qc)`. A shared module avoids `shared/` importing a feature and lets the sign-out dialog reuse the editor's wording word for word. **Rejected:** a React context (the draft must outlive `AssignScreen`'s unmount, which the per-`QueryClient` map already gives); exporting the map from `AssignScreen.tsx` (a feature importing another feature's internals).

### 8. Trial mode and the prototype do not change
Trial mode has no accounts, so `Đăng xuất` is hidden when `trial` is true (like `Khôi phục dữ liệu mẫu` is shown only in trial). The trial UI is therefore pixel-identical, the prototype (which mirrors trial mode and has no sign-in screen) needs no edit, and there is no `[proto]` card. **Rejected:** a `Đăng xuất` in the prototype that the trial app does not show (breaks visual parity).

### 9. No new dependency, no new environment variable
`@supabase/supabase-js` ^2.119 already has `signInWithOAuth` and PKCE. `apps/web/.env.example` is unchanged.

## Contract

### Manual settings (outside the repo; no value is written into the repo)

Done once per Supabase project (dev and prod) by the stakeholder or the owner. Each step names a setting, never its value.

| # | Where | Setting |
|---|---|---|
| S1 | Google Cloud console → APIs & Services → OAuth consent screen | User type External; app name, support email; scopes `openid`, `email`, `profile` only (no verification needed); publishing status In production (Testing only lets listed test users in). |
| S2 | Google Cloud console → Credentials → Create OAuth client ID | Type Web application. Authorized redirect URI: the callback URL that Supabase shows on its Google provider page (`https://<project-ref>.supabase.co/auth/v1/callback`), one per Supabase project. Authorized JavaScript origins: the app's origins (dev localhost, the Cloudflare Pages address). |
| S3 | Supabase → Authentication → Sign In / Providers → Google | Enabled; Client ID and Client Secret from S2. The secret lives only in Supabase; the app never sees it. |
| S4 | Supabase → Authentication → Sign In / Providers → Email | Disabled. "Allow new users to sign up" stays on (a first Google sign-in creates the account). Manual linking stays off. |
| S5 | Supabase → Authentication → URL Configuration | Site URL: dev project `http://localhost:5173`; prod project the Cloudflare Pages address. Redirect URLs: the same origin with `/**` (dev also `http://localhost:5173/**`). Cloudflare preview addresses are not added. |

### One-time operations (SQL editor, as the project owner)

| # | When | What |
|---|---|---|
| O1 | Before the web build goes live | Apply migrations through `20261128002000_leader_handover.sql` (`supabase db push`, as today). |
| O2 | After S4, before anyone signs in with Google | Retire the email of every account without a Google identity (SQL below). Save the output of the first query first; it is the only record of the old addresses. |
| O3 | After Phi Le has signed in with Google once and sees `Vào nhóm` | Find his account id; then `bootstrap_group` if the project has no group, otherwise `hand_over_leader` (SQL below). |

```sql
-- O2. 1) Accounts that are not Google accounts (save this output).
select u.id, u.email, u.email_confirmed_at, m.group_id, m.role
  from auth.users u left join public.memberships m on m.user_id = u.id
 where not exists (select 1 from auth.identities g where g.user_id = u.id and g.provider = 'google');
-- O2. 2) Give each one a retired, unique address so no Google sign-in can be linked to it.
update auth.identities i
   set identity_data = i.identity_data || jsonb_build_object('email', 'retired-' || i.user_id || '@calis.invalid')
 where not exists (select 1 from auth.identities g where g.user_id = i.user_id and g.provider = 'google');
update auth.users u
   set email = 'retired-' || u.id || '@calis.invalid'
 where not exists (select 1 from auth.identities g where g.user_id = u.id and g.provider = 'google');

-- O3. 1) Phi Le's Google account (the newest Google account, checked by its name and time).
select u.id, u.created_at, u.raw_user_meta_data ->> 'full_name' as name
  from auth.users u join auth.identities g on g.user_id = u.id and g.provider = 'google'
 order by u.created_at desc limit 5;
-- O3. 2a) No group yet:
select public.bootstrap_group('Calis Lê Văn Tám', '<id from O3.1>', 'Phi Le');
-- O3. 2b) The group exists:
select public.hand_over_leader((select id from public.groups limit 1), '<id from O3.1>', 'Phi Le');
```

### Data model

No table, column, index or policy changes. One new migration with one function.

### Database function (new migration `supabase/migrations/20261128002000_leader_handover.sql`)

Header comment: `-- Capability: membership (openspec/specs/membership/spec.md). Change google-sign-in: the leader's Google account.`

`public.hand_over_leader(p_group uuid, p_new_leader uuid, p_display_name text) returns void`
- `language plpgsql security definer set search_path = public`.
- Callable only by the owner: `revoke execute on function public.hand_over_leader(uuid, uuid, text) from public, anon, authenticated;` (same as `bootstrap_group`).
- Steps, in this order, in one transaction:
  1. `if not exists (select 1 from groups where id = p_group)` → `raise exception 'no such group' using errcode = 'P0001'`.
  2. `if not exists (select 1 from auth.users where id = p_new_leader)` → `raise exception 'no such account' using errcode = 'P0001'`.
  3. `if exists (select 1 from memberships where user_id = p_new_leader and group_id <> p_group)` → `raise exception 'already a member of another group' using errcode = 'P0001'`.
  4. `insert into profiles (id, display_name) values (p_new_leader, p_display_name) on conflict (id) do update set display_name = excluded.display_name;` (as `bootstrap_group`; the `check` on `display_name` length applies).
  5. `update memberships set role = 'member' where group_id = p_group and role = 'leader' and user_id <> p_new_leader;`
  6. `insert into memberships (group_id, user_id, role, level) values (p_group, p_new_leader, 'leader', 'adv') on conflict (group_id, user_id) do update set role = 'leader';` (a new leader starts at `adv` as in `bootstrap_group`; an existing member keeps their level).
- Calling it twice with the same account changes nothing the second time.
- `join_group`, `bootstrap_group` and every policy are unchanged.

`supabase/seed.sql`: its header comment changes from "first sign-in of the leader's account" to "first Google sign-in of the leader's account" and adds the `hand_over_leader` line for an existing group. No data statements change.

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
  `prompt: 'select_account'` makes Google show the account chooser every time, so someone who signed out from `Vào nhóm` can pick another account.
- `me()`: right after `const id = await uid();` add `sessionStorage.removeItem(SIGN_IN_KEY); cleanAuthParams();`. Nothing else in `me()` changes.

### Other API implementations

- `apps/web/src/shared/api/local/localApi.ts` line `async signIn() {}, async verifyCode() {}, async signOut() {},` becomes `async signInWithGoogle() {}, async lastSignInFailed() { return false; }, async signOut() {},`.
- `apps/web/src/test/fakeApi.ts`: replace `signIn` and `verifyCode` with `signInWithGoogle: vi.fn(async () => undefined), lastSignInFailed: vi.fn(async () => false),`; keep `signOut`.

### `apps/web/src/shared/keptWork.ts` (new)

```ts
import type { QueryClient } from '@tanstack/react-query';
/** The question the Giao bài editor asks before dropping its workout; null when nothing is unsaved. */
export type UnsavedWorkout = { isEdit: boolean; text: string };
export type KeptWork = { userId: string; unsaved: UnsavedWorkout | null; state: unknown };
// Kept per query client, so another tab or screen never drops a workout being written, until the page reloads or the person signs out.
const kept = new WeakMap<QueryClient, KeptWork>();
export function keepWork(qc: QueryClient, entry: KeptWork): void { kept.set(qc, entry); }
export function keptWork(qc: QueryClient): KeptWork | undefined { return kept.get(qc); }
export function unsavedWorkout(qc: QueryClient, userId: string): UnsavedWorkout | null {
  const entry = kept.get(qc);
  return entry?.userId === userId ? entry.unsaved : null;
}
export function forgetWork(qc: QueryClient): void { kept.delete(qc); }
```

### `apps/web/src/features/assignments/AssignScreen.tsx`

- Delete `const kept = new WeakMap<QueryClient, Kept>();` and its comment; drop `type QueryClient` from the react-query import if unused. `type Kept` stays.
- `const before = kept.get(qc);` → `const before = keptWork(qc)?.state as Kept | undefined;`
- After `const daysText = …` (currently line 325) and before `return (`, add:
  ```ts
  /** The question asked before this workout is dropped, here and when the leader signs out (keptWork.ts). */
  const unsaved: UnsavedWorkout | null = dirty ? {
    isEdit,
    text: `${isEdit ? `Thay đổi ở bài của ${who}` : `Bài cho ${who}`}${validDates.length ? ` · ${daysText(validDates)}` : ''} ${isEdit ? 'chưa lưu' : 'chưa giao'}.`,
  } : null;
  useEffect(() => { keepWork(qc, { userId, unsaved, state: { userId, visit, day, draft, pristine, moreDays, lessonName, returnTo } satisfies Kept }); },
    [qc, userId, visit, day, draft, pristine, moreDays, lessonName, returnTo, unsaved?.isEdit, unsaved?.text]);
  ```
  and delete the old `useEffect(() => { kept.set(qc, …) }, …)` (currently lines 138–139). The effect must move below `unsaved`: its dependency list reads `unsaved`, which does not exist yet at line 138.
- `leave()`: `kept.set(qc, { userId, visit, day, draft: null, … })` → `keepWork(qc, { userId, unsaved: null, state: { userId, visit, day, draft: null, pristine: '', moreDays: false, lessonName: null, returnTo: { kind: 'assign' } } satisfies Kept });`
- The `Bỏ thay đổi?` / `Bỏ bài đang soạn?` dialog body becomes `<p>{unsaved?.text}</p>` (the same string, built once). Title, labels and behaviour are unchanged.

### `apps/web/src/shared/useSignOut.ts` (new)

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { forgetWork } from './keptWork';
/** Signs out on this device and drops everything the app holds about the group; App then shows the sign-in screen. */
export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: async () => {
      forgetWork(qc);
      history.replaceState(null, '', location.pathname);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      await qc.resetQueries({ queryKey: ['me'] });
    },
  });
}
```
The work runs in the hook's `onSuccess`, not in `mutate(…, { onSuccess })`, because the calling screen unmounts while it runs.

### UI contract

All text is Vietnamese and exact. Classes and components reuse what exists (`screen narrow`, `btn pri`, `btn ghost`, `menu-row`, `err`, `ActionButton`, `ConfirmDialog`).

**Sign-in screen** (`SignIn.tsx`, export `SignIn()` with no props; the email-code component is replaced, the doc comment becomes `/** Sign-in: Google only (knowledge/decisions/google-sign-in.md). */`):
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

**Code entry `Vào nhóm`** (`JoinGroup.tsx`): unchanged fields, messages and disabled rule (`Vào nhóm` disabled when `Mã mời` or `Tên hiển thị` is empty after trim, or while joining). Add below the `Vào nhóm` button:
```
<ActionButton type="button" className="btn ghost" disabled={signOut.isPending} onClick={() => signOut.mutate()}>Đăng xuất</ActionButton>
{signOut.isError && <p className="err" role="alert">Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.</p>}
```
with `const signOut = useSignOut();`. After an invalid, replaced or expired code, the typed code and name stay (state is not reset on error; keep it that way).

**Tôi tab** (`ProfileScreen.tsx`), in the `Cài đặt` panel right after `<NotificationSettings />` and before the trial rows:
```
{!trial && <ActionButton type="button" className="menu-row" disabled={signOut.isPending} onClick={requestSignOut}>Đăng xuất</ActionButton>}
{!trial && signOut.isError && <p className="err" role="alert">Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.</p>}
{ask && <ConfirmDialog title={ask.isEdit ? 'Bỏ thay đổi?' : 'Bỏ bài đang soạn?'} confirmLabel={ask.isEdit ? 'Bỏ thay đổi' : 'Bỏ bài này'}
  cancelLabel={ask.isEdit ? 'Tiếp tục sửa' : 'Tiếp tục soạn'} loading={signOut.isPending}
  onClose={() => setAsk(null)} onConfirm={() => signOut.mutate()}><p>{ask.text}</p></ConfirmDialog>}
```
- `const signOut = useSignOut(); const [ask, setAsk] = useState<UnsavedWorkout | null>(null);`
- `const requestSignOut = () => { const u = unsavedWorkout(qc, me.id); if (u) setAsk(u); else signOut.mutate(); };` (`qc` already exists in `ProfileScreen`).
- Keep working (`Tiếp tục sửa` / `Tiếp tục soạn`, the backdrop or Escape): the dialog closes, nothing else happens; the kept workout is untouched, so Giao bài shows it again.
- Drop (`Bỏ thay đổi` / `Bỏ bài này`): signs out; `useSignOut` forgets the workout.
- No unsaved workout: no dialog, sign-out starts at once.
- Disabled reason: while signing out the row is disabled (the screen then disappears).

**App gate** (`App.tsx`): `<SignIn onSignedIn={() => me.refetch()} />` → `<SignIn />`. Nothing else changes: `me.isPending` → `Đang tải…`; `me.isError` → sign-in screen only (no tabs, no header brand bar); `me.data === null` → `Vào nhóm` only; a member → tabs, Lịch by default.

**Unsaved input:** reload drops a kept workout (as today). Tab switch keeps it (as today). Sign-out asks, then drops it. The `Vào nhóm` fields are lost on reload (as today; not in scope).

**Back button:** after sign-out the earlier `#tab` history entries only change the hash; `me` is signed out, so `App` shows the sign-in screen for every entry. After a successful Google sign-in the `?code=` URL is replaced, so Back never returns to the callback.

### Seed and trial data

No change. Trial mode keeps its seeded group and member picker; `localApi.signInWithGoogle` is a no-op and `lastSignInFailed` returns `false`.

## Module map

Every path below exists (`git ls-files`) unless marked **new**. Parts 1, 2 and 3 touch disjoint files and run in parallel; part 4 runs after them.

### Part 1 `[db]` — leader handover and access proofs
- **new** `supabase/migrations/20261128002000_leader_handover.sql` — imitate `bootstrap_group` in `supabase/migrations/20261128000100_membership.sql`.
- `supabase/tests/harness.ts` — add to `TestDb`:
  ```ts
  /** Runs SQL as a request without a signed-in user (the anon role), with row-level security enforced. */
  async anon<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]>
  ```
  Same body as `as()` but sets `request.jwt.claim.sub` to `''` and `set role anon`.
- **new** `supabase/tests/google-sign-in.test.ts` — imitate `supabase/tests/membership.test.ts` (and `setupGroup` from `fixtures.ts`). Data for the read checks: one `add_session`, one `assign_workout`, one `create_challenge` and the feed event from `cancel_session`, with arguments copied from `park-sessions.test.ts`, `workouts.test.ts` and `challenges-notifications.test.ts`.
- `supabase/seed.sql` — header comment only (see Contract).

### Part 2 `[ui]` — Google sign-in and the gate
- `apps/web/src/shared/api/types.ts` — the `Api` changes.
- `apps/web/src/shared/api/supabaseApi.ts` — client options, removed email calls, new calls.
- `apps/web/src/shared/api/local/localApi.ts` — the one line.
- `apps/web/src/test/fakeApi.ts` — the two mocks.
- `apps/web/src/features/onboarding/SignIn.tsx` — rewritten as specified; imitate `JoinGroup.tsx`.
- `apps/web/src/app/App.tsx` — `<SignIn />`.
- `apps/web/src/features/onboarding/onboarding.test.tsx` — tests below; delete `sends a sign-in code to the email`.
- **new** `apps/web/src/app/app.test.tsx` — imitate `apps/web/src/features/profile/profile.test.tsx`; mock `../shared/api` with `{ trial: false, configured: true, get api() { return h.api; } }` and `./TrialBar` with `{ TrialWho: () => null }` (keeps PGlite out of jsdom).

### Part 3 `[ui]` — sign-out and the unsaved workout
- **new** `apps/web/src/shared/keptWork.ts`.
- **new** `apps/web/src/shared/useSignOut.ts`.
- `apps/web/src/features/assignments/AssignScreen.tsx` — use `keptWork.ts`, build `unsaved`.
- `apps/web/src/features/profile/ProfileScreen.tsx` — `Đăng xuất` row and dialog.
- `apps/web/src/features/onboarding/JoinGroup.tsx` — `Đăng xuất` button.
- `apps/web/src/features/assignments/assign.test.tsx` — the four unsaved-work scenarios; imitate its `Screens` helper and the `Another screen` test.
- **new** `apps/web/src/shared/signOut.test.tsx` — imitate `profile.test.tsx`; mock `../shared/api` (relative path `./api`) with `trial: false`.

Part 3 uses only `api.signOut`, which exists before and after Part 2, so the parts do not depend on each other.

### Part 4 docs (TL at close, after merge)
- `README.md` "Connecting to Supabase": replace step 3 with S1–S5 and O2–O3 (names only, no values; copy the SQL from this design).
- `knowledge/decisions/infrastructure.md`: Resend is no longer needed for sign-in.
- `knowledge/product/overview.md` (membership row and Backend row "Auth (Google)"), `knowledge/log.md`, `docs/ui-spec.md` (the new labels: `Đăng nhập bằng Google`, `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`, `Đăng xuất`, `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.`).

No `[proto]` part (Decision 8) and no `[e2e]` part: trial mode does not change, and the existing e2e run is the regression check.

## Test strategy

Trial mode and PGlite have no Supabase Auth. Database rules are tested on PGlite as the `authenticated` role (`as`) and the `anon` role (`anon`); screens are tested with the fake API; the Google redirect, session storage and the Supabase settings are checked by hand on the dev Supabase project (M-checks), and the TL's report lists each M-check with its result.

### Test file headers
- `supabase/tests/google-sign-in.test.ts`: `// spec: membership (Access only for members, Sign out, Leader signs in with Google, Joining with a code) — change google-sign-in`
- `apps/web/src/app/app.test.tsx`: `// spec: membership (Sign in with Google, Access only for members, Joining with a code) — change google-sign-in`
- `apps/web/src/features/onboarding/onboarding.test.tsx`: `// spec: membership (Sign in with Google, Joining with a code)`
- `apps/web/src/shared/signOut.test.tsx`: `// spec: membership (Sign out, Sign-out with unsaved work asks first) — change google-sign-in`
- `apps/web/src/features/assignments/assign.test.tsx`: add the line `//   Sign-out with unsaved work asks first (membership, change google-sign-in): "Sign-out with an unsaved workout asks first", "Keeping the workout cancels sign-out", "Dropping the workout signs out".`

### Scenario → test

| Scenario | Layer · file | What the test does |
|---|---|---|
| Sign-in screen offers only Google | component · onboarding | `<SignIn />`: button `Đăng nhập bằng Google`; `queryByRole('textbox')` is null; no `Email`, `Mã 6 số`, password label. Click → `signInWithGoogle` called. |
| First Google sign-in shows the code entry | component · app + M1 | `<App />` with `me` → `null`: heading `Vào nhóm`, fields `Mã mời`, `Tên hiển thị`; no `navigation`, no `Lịch`. |
| Returning member skips the code entry | component · app + M4 | `me` → `leo`: tab `Lịch` shown, no `Vào nhóm`; `joinGroup` not called. |
| Cancelled Google sign-in stays signed out | component · onboarding + M2 | (a) `lastSignInFailed` → `true`: message shown, button enabled. (b) `signInWithGoogle` rejects: message shown. |
| Reload keeps a member signed in | component · app + M3 | Unmount and render a fresh `<App />` with `me` → `leo`: `Lịch` shown, no sign-in button. |
| Signed-in non-member sees only the code entry | component · app | `me` → `null`: only `Vào nhóm`; none of `Lịch`, `Tập chung`, `Nhóm`, `Tôi`, `Giao bài`. |
| Code entry returns after reload | component · app + M3 | Fresh render with `me` → `null` twice: `Vào nhóm` both times. |
| Signed-in non-member reads no group data | db · google-sign-in | A non-member account reads `memberships`, `profiles` (other than self), `assignments`, `sessions`, `challenges`, `feed_events` and `day_roster('2026-11-26')`: 0 rows each, while a member sees ≥ 1 of each. |
| Signed-out visitor reads no group data | db · google-sign-in | Same reads with `db.anon`: 0 rows each. |
| Member signs out from the Tôi tab | component · signOut + M5 | `Gate` (test component: `useMe().isError ? <p>Đã đăng xuất</p> : <ProfileScreen />`): click `Đăng xuất` → `signOut` called once, then `me` rejects `not signed in` → `Đã đăng xuất` shown. |
| Wrong Google account signs out from the code entry | component · signOut + M6 | `<JoinGroup />`: click `Đăng xuất` → `signOut` called; `me` query refetched. |
| Reload after sign-out stays signed out | component · app + M5 | `me` rejects `not signed in`: button `Đăng nhập bằng Google`, no tabs; also after `location.hash = '#today'` (Back). |
| Signed-out session cannot read group data | db · google-sign-in + M9 | After the member's reads succeed, the same reads with `db.anon` (what the app sends once the session is gone) return 0 rows. M9 proves the ended refresh token is refused. |
| Sign-out with an unsaved workout asks first | component · assign | Phi with `Sửa bài` dirty, switch to `<ProfileScreen />`, click `Đăng xuất`: dialog `Bỏ thay đổi?` with the editor's text; `signOut` not called. |
| Keeping the workout cancels sign-out | component · assign | Then `Tiếp tục sửa`: no dialog, `signOut` not called, `Đăng xuất` still there; back to Giao bài shows the editor with the typed note. |
| Dropping the workout signs out | component · assign | Then `Bỏ thay đổi`: `signOut` called; back to Giao bài shows no editor (`forgetWork`). |
| Sign-out without unsaved work asks nothing | component · signOut | Phi, nothing kept: click `Đăng xuất` → no dialog, `signOut` called. |
| Leader's Google account becomes the leader | db · google-sign-in + M8 | `setupGroup()` (old leader), new account, `db.admin('select public.hand_over_leader($1,$2,$3)', [group, google, 'Phi Le'])`: new account `role = 'leader'`, exactly one leader row, old account `member`, the new leader can `create_invite()`. Also: `db.as(member, …hand_over_leader…)` and `db.anon(…)` are rejected (`permission denied`); unknown group → `no such group`; unknown account → `no such account`; a second call changes nothing. |
| Same email does not link accounts | manual · M7 | Not reproducible without Supabase Auth (the shim's `auth.users.email` is unique). |
| Valid code | db · membership.test.ts (exists) + component · app | App: `me` → `null`, then `joinGroup` resolves and `me` → `leo`: `Lịch` shown. |
| Expired code | db (exists) + component · onboarding | Rename `explains an expired invite code` to `Expired code`; also assert both fields keep `LVT-7Q2K` and `Leo`. |
| Invalid code shows a Vietnamese message | db · google-sign-in + component · onboarding | DB: `join_group('LVT-ZZZZ', 'Leo')` → `invite code is invalid`, no row. UI: `joinGroup` rejects `invite code is invalid` → `Mã mời không đúng. Kiểm tra lại giúp mình nhé.`, fields keep their values. |
| Replaced code is rejected as invalid | db · google-sign-in | Code A, then code B, join with A → `invite code is invalid`, no row. |
| Code entry needs a code and a name | component · onboarding | `Vào nhóm` disabled when empty, when only one is filled, when one is spaces; enabled with both. |
| Joining without signing in is rejected | db · google-sign-in | `db.anon('select public.join_group($1, $2)', [code, 'X'])` → `sign in first`; memberships count unchanged. |
| One code lets several people join | db · google-sign-in | Two accounts join with the same code: both `member`/`base`. |
| Already a member | db · membership.test.ts (exists) | Unchanged. |

### Manual checks on the dev Supabase project (after S1–S5, O1–O3; `npm run dev` with `apps/web/.env.local`)

| # | Steps | Expected |
|---|---|---|
| M1 | New Google account → `Đăng nhập bằng Google` | Google account chooser; back on `Vào nhóm`; `auth.users` has a new row with a `google` identity. |
| M2 | Click the button, then Cancel on Google's page; again, then the browser's Back | Sign-in screen with `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` both times; not signed in. |
| M3 | Signed in as a member, reload; close the tab and reopen; same as a non-member | Lịch without signing in; the non-member sees `Vào nhóm`. |
| M4 | Member signs out and signs in with the same account | Lịch and tabs, role and level unchanged. |
| M5 | Tôi → `Đăng xuất`; reload; Back several times | Sign-in screen every time; the URL has no `#tab`. |
| M6 | On `Vào nhóm`, `Đăng xuất`, then sign in | Google shows the account chooser; another account can be chosen. |
| M7 | Dashboard → Users → Add user with a tester's Gmail address (auto-confirm); run O2; sign in with that Gmail | A new `auth.users` row; the old one keeps its `retired-…` address; `Vào nhóm` shown. |
| M8 | O3 on the dev project | Phi Le (reload) sees Lịch and `Giao bài`; `select count(*) from memberships where role = 'leader'` = 1. |
| M9 | Copy the refresh token from local storage before `Đăng xuất`; after it, `POST /auth/v1/token?grant_type=refresh_token` with it | Refused (4xx). |
| M10 | iPhone: Safari and the home-screen app; Android Chrome | Sign-in completes and the session survives reopening (see Risks). |

### Commands
- `npm test -w @calis/db -- tests/google-sign-in.test.ts tests/membership.test.ts`
- `npm test -w @calis/web -- src/app/app.test.tsx src/features/onboarding/onboarding.test.tsx` (Part 2)
- `npm test -w @calis/web -- src/shared/signOut.test.tsx src/features/assignments/assign.test.tsx src/features/profile/profile.test.tsx` (Part 3)
- Integration: `npm run check`, then `npm run e2e -w @calis/web -- --workers=1` (trial mode unchanged; must stay green). Visual parity is not affected (Decision 8).

## Accepted exception

The scenario `Same email does not link accounts` has no automated test: PGlite's Auth shim cannot link identities. The stakeholder accepted manual check M7 as its only proof on 2026-12-16. Every other scenario of the change has a test.

## Risks / Trade-offs

- [Supabase links same-email accounts and cannot be told not to] → Email provider off (S4) plus the one-time O2 step before any Google sign-in; M7 proves it. If O2 is skipped in a project and an old account shares Phi Le's Gmail, his Google sign-in lands in the old account; the fix is O2 then a sign-out and sign-in.
- [An access token issued before sign-out works until it expires (Supabase default one hour)] → the app drops it at sign-out, the refresh token is revoked (M9). Shortening the JWT lifetime is a dashboard setting, not done here.
- [The old leader account stays in the group as a member after `hand_over_leader`, so Nhóm may show two "Phi Le"] → only when a group already existed with a hand-made leader account; removing members is a later change. On a fresh project O3 uses `bootstrap_group` and nothing extra appears.
- [iOS home-screen apps keep their own storage; an OAuth redirect may finish in Safari instead] → M10 checks it; if it fails, the group signs in from Safari and adds the app to the home screen after, or a later change moves to a popup flow for standalone mode.
- [A network error on start-up makes `me()` fail, which shows the sign-in screen to a signed-in person] → existing behaviour; signing in again restores the session. Not changed here.
- [Push subscriptions stay on a device after sign-out] → out of scope; noted for a later change.
- [`prompt: 'select_account'` adds one tap for returning members] → accepted; it is what makes the wrong-account case work.

## Migration Plan

1. Merge the change; apply O1 to the dev project; S1–S5 for dev; O2; run M1–M10 with `npm run dev`.
2. Prod: O1, S1–S5 (prod values), O2, deploy the web build to Cloudflare Pages, Phi Le signs in, O3, M3–M5 and M8 on prod.
3. Rollback: redeploy the previous web build and re-enable the Email provider (email sign-in still needs Resend, so this only restores the old, non-working state). `drop function public.hand_over_leader(uuid, uuid, text);` removes the migration's only object. Retired addresses are restored by hand from the O2 output if ever needed.

## Open Questions

- Whether the dev and prod Supabase projects already hold a group decides between O3 2a and 2b at setup time; both are built and tested, so the answer does not change the design.
