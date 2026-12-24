# FB-2 · Client contract and shell for the vice lead
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 2.1–2.4 · Depends on: none

## Goal
Add the `Role` type, `leads()`, `ROLE_LABEL`, `setViceLead` in every Api, the error texts, and make the shell, Giao bài guard, Lịch, Tôi and notification text follow `leads(role)`.

## Scenarios (test names, exact)
app-shell (specs/app-shell/spec.md)
- Vice lead sees the Giao bài tab · new · `app/vice-lead.test.tsx`
- Role read after losing the role removes Giao bài · new · `app/vice-lead.test.tsx`
- Reload after losing the role hides Giao bài · new · `app/vice-lead.test.tsx`
- Appointed while the app is open · new · `app/vice-lead.test.tsx`
- Giao bài without the role says who assigns · new (rename of the old "Chỉ trưởng nhóm giao bài." test) · `assign.test.tsx`
- Saving after losing the role is rejected and keeps the draft · new · `assign.test.tsx`
- Vice lead keeps a draft across tabs · new · `assign.test.tsx`
- Vice lead sign-out with an unsaved workout asks first · new · `profile.test.tsx`
- Vice lead sees the Lịch shortcut to Giao bài · new · `calendar.test.tsx`
membership (specs/membership/spec.md)
- Vice lead's Tôi tab says Vice lead · new · `profile.test.tsx`
- Leader's Tôi tab still says Trưởng nhóm · already holds · `profile.test.tsx`
- Returned vice lead shows no role label · new · `profile.test.tsx`
- Vice lead's Lịch shortcut says Vice lead · new · `calendar.test.tsx`
notifications (specs/notifications/spec.md)
- Notification settings name the vice lead · new · `notifications.test.tsx`

## Contract (design.md › Contract › Client API and UI table)
`types.ts`: `export type Role = 'leader' | 'vice_lead' | 'member';` used by `Me.role` and `MemberSchedule.role` (required).
`Api.setViceLead(userId: string, on: boolean): Promise<void>` → rpc `set_vice_lead { p_user, p_on }` in `supabaseApi.ts`; in `local/localApi.ts` the same rpc as the other local methods; `fakeApi`: `setViceLead: vi.fn(async () => undefined)` next to `setLevel`.
`trialMembers()` in `local/localApi.ts` returns `{ current, members: Array<{ id; name; role: Role }> }` and reads roles with `db.admin('select user_id::text as id, role::text as role from public.memberships')`, dropping the `leader` boolean. `local/disabled.ts` gets the same type.
`shared/roles.ts` (exact):
```ts
import type { Role } from './api/types';

/** The leader or a vice lead: may use every leader screen and control (change vice-lead). */
export const leads = (role: Role | undefined | null): boolean => role === 'leader' || role === 'vice_lead';

/** The role shown before the level on Tôi and on the Lịch shortcut; members show none. */
export const ROLE_LABEL: Record<Role, string | null> = { leader: 'Trưởng nhóm', vice_lead: 'Vice lead', member: null };
```
`labels.ts` `errorText`: insert first, before the `expired` line:
```ts
if (m.includes("cannot change the leader's level or days")) return 'Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.';
if (m.includes('only the group leader')) return 'Chỉ trưởng nhóm làm được việc này.';
```
and change the `only the leader` line to return `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`
UI:
- `App.tsx`: `const leader = leads(me.data?.role)` for the Giao bài tab, its dot, and `planOverview` enabled.
- `AssignScreen.tsx`: when `me.data` is loaded and `!leads(me.data.role)`, return `<div className="screen"><p className="muted">Chỉ trưởng nhóm và vice lead giao bài.</p></div>`. A `useEffect` placed before the first early return calls `forgetWork(qc)` when `me.data && !leads(me.data.role)`. A rejected save keeps the editor and its draft (existing error path, unchanged).
- `CalendarScreen.tsx`: `leaderLink` uses `leads(me.data?.role)`; the shortcut's `<span className="lab">` shows `ROLE_LABEL[me.data.role]`; the member reminder (`role === 'member'`) is unchanged.
- `ProfileScreen.tsx`: level line `{ROLE_LABEL[me.role] && `${ROLE_LABEL[me.role]} · `}Nhóm {LEVEL_NAME[me.level]}`.
- `NotificationSettings.tsx`: `khi trưởng nhóm giao hoặc sửa bài riêng cho bạn` → `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn`.
- `TrialBar.tsx`: option suffix: `leader` → ` (trưởng nhóm)`, `vice_lead` → ` (vice lead)`, otherwise none (adapt to the new `members` shape).

## Files
Create: `apps/web/src/shared/roles.ts`, `apps/web/src/app/vice-lead.test.tsx`
Edit:
- `apps/web/src/shared/api/types.ts`
- `apps/web/src/shared/api/supabaseApi.ts`
- `apps/web/src/shared/api/local/localApi.ts`
- `apps/web/src/shared/api/local/disabled.ts`
- `apps/web/src/test/fakeApi.ts`
- `apps/web/src/shared/labels.ts`
- `apps/web/src/app/App.tsx`
- `apps/web/src/app/TrialBar.tsx`
- `apps/web/src/features/assignments/AssignScreen.tsx`
- `apps/web/src/features/calendar/CalendarScreen.tsx`
- `apps/web/src/features/profile/ProfileScreen.tsx`
- `apps/web/src/features/profile/NotificationSettings.tsx`
- `apps/web/src/features/assignments/assign.test.tsx`
- `apps/web/src/features/assignments/members.test.tsx` (only add `role: 'member'` to its two `memberSchedules` fixtures; nothing else, its new tests are FB-5's)
- `apps/web/src/features/calendar/calendar.test.tsx`
- `apps/web/src/features/profile/profile.test.tsx`
- `apps/web/src/features/profile/notifications.test.tsx`
Touch nothing else. Do not edit `MembersPanel.tsx`, `SessionsScreen.tsx`, `GroupScreen.tsx`, `Challenges.tsx`, `PhotoParts.tsx` (wave 2).

## Pattern to follow
`apps/web/src/app/app.test.tsx` for the new App test (mocks, render, `fakeApi`); the leader sign-out test in `profile.test.tsx` for the sign-out scenario.

## Test setup
- `fakeApi.ts`: add `export const dong: Me = { ...leo, id: 'dong', name: 'Đông', level: 'mid', role: 'vice_lead' };`.
- `app/vice-lead.test.tsx` renders `<App />`. Mocks exactly as in `app.test.tsx`: `vi.mock('../shared/api', () => ({ trial: false, configured: true, get api() { return h.api; } }))`, `vi.mock('./TrialBar', () => ({ TrialWho: () => null }))`, `vi.mock('../shared/ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge)`. The tree reads `trial`, `configured` and `api` from `shared/api`.
- Simulate the role read with `act(() => { focusManager.setFocused(false); focusManager.setFocused(true); })` from `@tanstack/react-query`.
- `assign.test.tsx`: add `role: 'member'` to the `MEMBERS` fixture mapping (`memberSchedules` mock). The old test that expects `Chỉ trưởng nhóm giao bài.` now expects `Chỉ trưởng nhóm và vice lead giao bài.` and is renamed "Giao bài without the role says who assigns". "Saving after losing the role is rejected and keeps the draft": `fakeApi(dong)`, `assignWorkout` rejects `new Error('only the leader can do this')`; expect the text `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` inside the editor (assert by text; the existing save-error element keeps its current role, `status`, unchanged) and the editor still on screen with the draft.
- Scenarios in `app/vice-lead.test.tsx`: `me` → `dong`: nav has `Giao bài`. `me` switches to a member, then focus: no `Giao bài` tab, `#assign` shows `Chỉ trưởng nhóm và vice lead giao bài.` with no editor, sign-out asks nothing. A fresh render as a member: four tabs. `leo`, then `{ ...leo, role: 'vice_lead' }` and focus: `Giao bài` appears.
- Each test file keeps (or gets) a `// spec:` header naming its requirements; the new file: `// spec: app-shell (Navigation, Vice lead sees the leader's controls, Permission messages, Role changes while the app is open) — change vice-lead`.

## Steps
1. Write the tests named as the scenarios (and the fixture/role edits so the files compile); run them and see them fail. Commit: `test(FB-2): vice lead shell scenarios`
2. Implement until green; run the type check. Commit: `feat(FB-2): vice lead role in the client shell`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/app/vice-lead.test.tsx src/features/assignments/assign.test.tsx src/features/calendar/calendar.test.tsx src/features/profile` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
Also run `npm test -w @calis/web -- src/app` once for the other App tests.

## Reach (for screen acceptance lines)
- Giao bài without the role: open `#assign` as a member (app start → address `#assign`).
- Tôi: bottom tab Tôi.
- Lịch shortcut: tab Lịch → today's card `Giao bài · hôm nay`.
- Notification settings: Tôi → notification section.

## Acceptance (QE checks each line)
- [ ] Every scenario name above appears as a test title in the named file and passes (`grep` each).
- [ ] `shared/roles.ts` equals the exact text above.
- [ ] `grep -rn "role === 'leader'" apps/web/src/app apps/web/src/features/assignments/AssignScreen.tsx apps/web/src/features/calendar apps/web/src/features/profile` shows no permission check left (only comparisons that are not permission checks, none expected).
- [ ] `errorText('only the leader can do this')` gives `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`; `'only the group leader'` gives `Chỉ trưởng nhóm làm được việc này.`; the Q10 message gives `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`
- [ ] The `Api` type, `supabaseApi`, `localApi`, `disabled` and `fakeApi` all have `setViceLead`; `npm run typecheck` is green.
- [ ] In the trial picker (`npm start`, :5173) the leader option still reads `(trưởng nhóm)`; no other option has a suffix.
- [ ] `members.test.tsx` differs from `change/vice-lead` only by the two `role: 'member'` additions.

## Notes
- Amended after QE round 1: the save-error role is not changed by this FB (spec asks only for the text and the kept draft).
- Decision: `trialMembers()` has no silent default. A membership row missing for a user throws, instead of defaulting the role to `member`.

## Rules that apply
- Business rules live in the database; the client renders data (`leads()` only mirrors it for display).
- Every test carries its scenario's exact name; `test(` commit before `feat(`.
- `docs/ui-spec.md`: tap targets and wording as the existing screens.
