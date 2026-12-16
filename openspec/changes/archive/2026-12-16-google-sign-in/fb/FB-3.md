# FB-3 · Sign-out and the unsaved workout
Dev: dev-3 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 3.1–3.4 · Depends on: none

## Goal
Add `Đăng xuất` on the Tôi tab and on `Vào nhóm`, drop everything the app holds about the group on sign-out, and ask first when the leader has an unsaved workout.

## Scenarios (test names, exact)
Test names equal the scenario names.
- `apps/web/src/shared/signOut.test.tsx` (new), header `// spec: membership (Sign out, Sign-out with unsaved work asks first) — change google-sign-in`:
  - Member signs out from the Tôi tab: `Gate` (test component: `useMe().isError ? <p>Đã đăng xuất</p> : <ProfileScreen />`): click `Đăng xuất` → `signOut` called once, then `me` rejects `not signed in` → `Đã đăng xuất` shown.
  - Wrong Google account signs out from the code entry: `<JoinGroup />`: click `Đăng xuất` → `signOut` called; `me` query refetched.
  - Sign-out without unsaved work asks nothing: Phi, nothing kept: click `Đăng xuất` → no dialog, `signOut` called.
- `apps/web/src/features/assignments/assign.test.tsx`, add this line to the header comment: `//   Sign-out with unsaved work asks first (membership, change google-sign-in): "Sign-out with an unsaved workout asks first", "Keeping the workout cancels sign-out", "Dropping the workout signs out".`
  - Sign-out with an unsaved workout asks first: Phi with `Sửa bài` dirty, switch to `<ProfileScreen />`, click `Đăng xuất`: dialog `Bỏ thay đổi?` with the editor's text; `signOut` not called.
  - Keeping the workout cancels sign-out: then `Tiếp tục sửa`: no dialog, `signOut` not called, `Đăng xuất` still there; back to Giao bài shows the editor with the typed note.
  - Dropping the workout signs out: then `Bỏ thay đổi`: `signOut` called; back to Giao bài shows no editor (`forgetWork`).
    Amendment (TL, 2026-12-16): `ProfileScreen` does not close the dialog after a successful sign-out (in the real App the screen unmounts when `me` resets). Do not change that behaviour and do not assert the dialog is gone. Assert `signOut` called once, then unmount `<ProfileScreen />` and render Giao bài fresh with the same query client: no editor is shown (the kept workout was forgotten).

## Contract (copied from design.md, only what this FB needs)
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

### Code entry `Vào nhóm` (`JoinGroup.tsx`)
Unchanged fields, messages and disabled rule. Add below the `Vào nhóm` button:
```
<ActionButton type="button" className="btn ghost" disabled={signOut.isPending} onClick={() => signOut.mutate()}>Đăng xuất</ActionButton>
{signOut.isError && <p className="err" role="alert">Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.</p>}
```
with `const signOut = useSignOut();`. After an invalid, replaced or expired code, the typed code and name stay (state is not reset on error; keep it that way).

### Tôi tab (`ProfileScreen.tsx`), in the `Cài đặt` panel right after `<NotificationSettings />` and before the trial rows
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

`Api.signOut(): Promise<void>` already exists on the `Api` interface and in `fakeApi.ts`; this FB does not edit them (FB-2 owns `types.ts` and `fakeApi.ts`).

### Test setup (`apps/web/src/shared/signOut.test.tsx`)
Mock `./api` (relative to `shared/`) with `trial: false` and the fake API (same shape as FB-2's `app.test.tsx` mock: `{ trial: false, configured: true, get api() { return h.api; } }`).

## Files
Create: `apps/web/src/shared/keptWork.ts`, `apps/web/src/shared/useSignOut.ts`, `apps/web/src/shared/signOut.test.tsx`
Edit: `apps/web/src/features/assignments/AssignScreen.tsx`, `apps/web/src/features/profile/ProfileScreen.tsx`, `apps/web/src/features/onboarding/JoinGroup.tsx`, `apps/web/src/features/assignments/assign.test.tsx`
Amendment (TL, 2026-12-16): in `assign.test.tsx` you may also change the one existing `vi.mock('../../shared/api', …)` factory (line ~35) by adding `trial: false` to the object it returns, because `ProfileScreen` reads `trial` from that module and the three new tests render it. No other line of the existing tests, mocks or assertions changes.
Touch nothing else. In particular do not edit `types.ts`, `fakeApi.ts`, `supabaseApi.ts`, `localApi.ts`, `SignIn.tsx`, `App.tsx` or `onboarding.test.tsx` (FB-2 owns them; both FBs run in wave 1 and share no file).

## Pattern to follow
- `apps/web/src/features/profile/profile.test.tsx`: mocks, `renderWithQuery`, fake `me` for `signOut.test.tsx`.
- `apps/web/src/features/assignments/assign.test.tsx`: its `Screens` helper and the `Another screen` test (line ~916) for the three unsaved-work tests.
- `AssignScreen.tsx` itself: the existing `Bỏ thay đổi?` dialog and the `daysText` string; the new `unsaved` object reuses that exact text.

## Steps
1. Write the six tests named as the scenarios (and the header line in `assign.test.tsx`); run them and see them fail. Commit: `test(FB-3): sign-out and the unsaved workout`
2. Add `keptWork.ts` and `useSignOut.ts`; move `AssignScreen` onto `keptWork.ts` (existing `assign.test.tsx` tests must stay green); add the `Đăng xuất` row and dialog in `ProfileScreen.tsx` and the button in `JoinGroup.tsx`. Run until green; run the type check. Commit: `feat(FB-3): sign out and keep unsaved workout`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/shared/signOut.test.tsx src/features/assignments/assign.test.tsx src/features/profile/profile.test.tsx`
Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`

## Reach (screens for the acceptance lines)
`Đăng xuất` is hidden in trial mode (`trial` true), so trial mode cannot show it. QE reaches the screens through the tests:
- Tôi tab with the row: `signOut.test.tsx` (`trial: false`, `<ProfileScreen />`).
- Dialog `Bỏ thay đổi?`: `assign.test.tsx` → Giao bài → pick a cell → type a note → switch to Tôi → `Đăng xuất`.
- `Vào nhóm` with `Đăng xuất`: `<JoinGroup />` in `signOut.test.tsx`.
- Trial regression: `npm start` → http://localhost:5173 → Tôi: Cài đặt shows no `Đăng xuất` row; Giao bài and its `Bỏ thay đổi?` dialog behave as before.

## Acceptance (QE checks each line)
- [ ] The six tests exist, each named exactly as its scenario, in `signOut.test.tsx` and `assign.test.tsx`; `signOut.test.tsx` has the `// spec:` header above; `assign.test.tsx` header has the new line.
- [ ] `test(FB-3)` commit comes before `feat(FB-3)`.
- [ ] Every test that was green in `assign.test.tsx` and `profile.test.tsx` before this FB is still green; none was edited except the header line, the three added tests and the one-line `trial: false` added to the `../../shared/api` mock factory (see Files, Amendment).
- [ ] `AssignScreen.tsx` has no module-level `WeakMap` any more; `grep -n "kept.set\|kept.get" apps/web/src/features/assignments/AssignScreen.tsx` finds nothing; the dialog text is the same string as before, built once as `unsaved.text`.
- [ ] `useSignOut.ts` equals the contract: `forgetWork`, `history.replaceState`, `removeQueries` for every key but `['me']`, `resetQueries(['me'])`, all in the hook's `onSuccess`.
- [ ] The Tôi `Đăng xuất` row is a `menu-row` button right after the notification settings, absent when `trial` is true; with an unsaved workout it opens `ConfirmDialog` with title `Bỏ thay đổi?` (edit) or `Bỏ bài đang soạn?` (new), labels exactly as in the contract; without one it signs out at once.
- [ ] `Tiếp tục sửa`, the backdrop and Escape close the dialog without calling `signOut`.
- [ ] `JoinGroup.tsx`: `Đăng xuất` is a `btn ghost` below `Vào nhóm`; the error text is `Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.` in a `p.err[role=alert]`, shown only after a failed sign-out; existing join behaviour and messages unchanged.
- [ ] Visual lines: no new CSS. The new buttons reuse `menu-row` and `btn ghost`; QE opens the screens in a browser only if a test harness page is available, otherwise states "no new CSS, existing classes" and checks `git diff --stat` shows no `.css` file.
- [ ] `git diff --stat` lists only the files under Files; no `.skip`, `.only`, `console.log`; no comments added except the doc comments written in the contract.
- [ ] Not tested here and not required of this FB: real Google sign-out and the ended refresh token (manual checks M5, M6, M9 on the dev Supabase project, run by the stakeholder after merge).

## Rules that apply
- Interface text is Vietnamese and exact as in the contract. Reuse `ConfirmDialog`, `ActionButton`, `menu-row`, `btn ghost`, `err`.
- Sign-out is `scope: 'local'` on the server side (FB-2); this FB only calls `api.signOut()`.
- No business rule in the client; no new dependency.
- Trial mode shows no `Đăng xuất`, so the trial UI and the prototype stay pixel-identical (design.md Decision 8; no `[proto]` card).
- S1–S5 and O1–O3 are the stakeholder's manual work, not part of this card.
