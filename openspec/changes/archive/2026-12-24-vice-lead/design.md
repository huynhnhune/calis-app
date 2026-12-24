# Design: vice-lead

Status: **approved BR (GATE 1, 2026-12-23)**. This design follows the stakeholder's answers recorded in `proposal.md` › Open questions and in `spec-review.md` › GATE 1 approval:
- Q3: the label is `Vice lead`;
- Q4: no limit on the number of vice leads;
- Q10: a vice lead may not change the leader's level or days;
- every other question: the recommended option.

## Context

See `proposal.md` (Why, What Changes). Constraints that shape the approach:

- Permissions live in Postgres. 30 call sites check `require_leader()` or `is_leader(group)`: 26 functions and 4 policies. Two of the policies are storage policies in `supabase_only` migrations, which the PGlite tests and trial mode do not load (`supabase/tests/harness.ts:11`, `apps/web/src/shared/api/local/localDb.ts:17`). `require_leader()` calls `is_leader`.
- `member_role` is an enum `('leader', 'member')`. `memberships_one_leader` is a partial unique index (`20261128000100_membership.sql:13,40`).
- `hand_over_leader` is revoked from every app role (`20261128002000_leader_handover.sql:22`).
- The latest bodies of `set_level` and `leader_set_training_days` are in `20261128000100_membership.sql` and `20261128000300_training_calendar.sql`. Both check only that the target is in the caller's group.
- The web reads the role from `api.me()` through `useMe()` (`shared/useMe.ts`). Eight files compare `role === 'leader'`.
- The query client uses `staleTime` 30 s and React Query's default refetch on focus (`app/main.tsx:11`). This is the "role read" of Q8.
- Each migration file runs in its own transaction: one `pg.exec` per file in PGlite, one transaction per file in `supabase db push`.

## Goals / Non-Goals

**Goals**
- One change point for "leader or vice lead". Every existing and future leader check follows it, with no edit to the 30 call sites.
- The two leader-only actions (appointing vice leads, changing the leader's own level or days) are guarded by one strict helper.
- One client helper for the role, so the eight screens cannot drift apart.

**Non-Goals**
- No limit on vice leads (Q4), so no index and no count check.
- No permission table or per-action roles.
- No change to `hand_over_leader`, `bootstrap_group`, `join_group`, `set_level_plan`, or the message `only the leader can do this` (existing tests match on it).
- No seed change (Q9), no notification on appointing (Out of scope), no iOS native change.

## Decisions

### D1. A third enum value `vice_lead`, added in its own migration
- **Choice:** `alter type public.member_role add value if not exists 'vice_lead'` goes alone in `20261128002300_vice_lead_role.sql`. Everything that uses the value goes in `20261128002400_vice_lead.sql`.
- **Why:** Postgres rejects a new enum value used in the transaction that added it ("unsafe use of new value"). The SQL-language `is_leader` body uses it.
- **Rejected:**
  - A boolean `memberships.is_vice_lead`. It allows "leader and vice lead" at once and needs a check constraint.
  - A text role column. That is a type change of a column several functions read.

### D2. Widen `is_leader`; add a strict `is_group_leader`
- **Choice:** `create or replace function public.is_leader(p_group uuid)` with `role in ('leader', 'vice_lead')`. A new `public.is_group_leader(p_group uuid)` checks the leader only.
- **Why:** all 30 call sites, the two storage policies included, call `is_leader` directly or through `require_leader`. Redefining it widens every one in one statement, and the storage policies follow on Supabase without being recreated. `hand_over_leader` does not call it, so it stays owner-only.
- **Q6 (yes):** the commitment-photo checks (`photos_read`, `challenge_participant_photos`, storage "challenge photos: owner or leader read") widen with the rest, as approved.
- **Rejected:** a new helper and an edit to each call site. That means 26 function bodies to copy and two storage policies to recreate in a `supabase_only` file that no test loads, for the same behaviour.
- **Cost:** the name `is_leader` now means "leader or vice lead"; its comment says so. Recorded in `knowledge/decisions/vice-lead-permissions.md`.

### D3. Q10: a guard on the leader as target, inside the two RPCs
- **Choice:** a helper `guard_leader_target(p_group, p_user)` raises `the vice lead cannot change the leader's level or days` (42501) when the target is the group's leader and the caller is not (`not is_group_leader`). `set_level` and `leader_set_training_days` are redefined with `perform guard_leader_target(g, p_user)`; the rest of each body is unchanged.
- **Why:** these are the only RPCs that change one person's level or days for someone else. The leader still changes his own; a vice lead still changes everyone else's, other vice leads included.
- **`set_level_plan` is not guarded.** The spec keeps "Vice lead sets a level's default days". The stakeholder confirmed on 2026-12-23 ("Cho phép") that this holds even for the leader's level: a leader without his own plan follows the new default, so his days can change indirectly.
- **Rejected:**
  - Hiding the controls on the leader's row for the vice lead. The spec asks for a refusal with the stakeholder's text, and a client-only rule could be bypassed.
  - A check in each RPC without a helper: the same rule twice.

### D4. One RPC `set_vice_lead(p_user, p_on)` for appointing and returning (Q1, Q2)
- **Choice:** one function with a boolean, because both directions share the checks.
- **Rules:**
  - the caller must be the leader (`is_group_leader`);
  - the target must be in the caller's group;
  - the leader cannot be appointed;
  - appointing a current vice lead, or returning someone who is not one, is rejected.
- **Q4:** with no limit, there is no index, no count and no "already has a vice lead" error.
- **Rejected:** two functions, `appoint_vice_lead` and `return_vice_lead`, would repeat the same checks.

### D5. `member_schedule_overview` returns the role
- **Choice:** drop and recreate it with an eighth column, `role public.member_role`.
- **Unchanged:** the sort and `self_managed` (`m.role <> 'leader'`), which is Q7 with no code change.
- **Why:** Từng thành viên must mark each `Vice lead` and pick the button label, and this is the list it already loads.
- **Rejected:** a separate `vice_leads()` RPC, which is one more query to keep in sync.

### D6. Client: one helper `leads(role)` and one label map
- **Choice:** a new `apps/web/src/shared/roles.ts` holds:
  - `leads(role)`: true for `leader` and `vice_lead`;
  - `ROLE_LABEL`: `leader` → `Trưởng nhóm`, `vice_lead` → `Vice lead` (Q3), `member` → `null`.
- Every `role === 'leader'` used for permissions becomes `leads(...)`. Only the appoint control checks `role === 'leader'`.
- **Rejected:** inline `role !== 'member'` checks. That is the same test written eight times, and wrong if a role is added later.

### D7. Q8: the role read drops the draft
- **Choice:** `AssignScreen` calls `forgetWork(qc)` in an effect when `me.data` is loaded and `!leads(me.data.role)`. A rejected save keeps the draft, because the editor's existing error path is unchanged.
- **Why:** after the role read the kept draft can no longer be saved. Left in `keptWork`, it would make sign-out ask `Bỏ thay đổi?` about a draft nobody can see.

### D8. Error texts
| Database message | Client text (`errorText`) |
|---|---|
| `only the leader can do this` (`require_leader`, unchanged) | `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` (D1) |
| `only the group leader can do this` (`set_vice_lead`) | `Chỉ trưởng nhóm làm được việc này.` |
| `the vice lead cannot change the leader's level or days` (`guard_leader_target`) | `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` (Q10) |

Why: the 13 existing assertions on `only the leader` stay valid. The two new messages do not contain the substring `only the leader`, so the mappings cannot catch each other.

## Contract

### Database

**Migration 1: `supabase/migrations/20261128002300_vice_lead_role.sql`** (exact content)

```sql
-- Capability: membership (openspec/specs/membership/spec.md). Change vice-lead: the vice lead role.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
alter type public.member_role add value if not exists 'vice_lead';
```

**Migration 2: `supabase/migrations/20261128002400_vice_lead.sql`** (exact content; the SA ran both migrations on top of all existing ones in PGlite on 2026-12-23; results are under Test strategy)

```sql
-- Capability: membership (openspec/specs/membership/spec.md). Change vice-lead: vice leads pass every
-- leader check except appointing (is_group_leader), changing the leader's level or days, and the owner-only handover.

-- Strictly the leader: appointing and returning vice leads, and changing the leader's own level or days.
create or replace function public.is_group_leader(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where group_id = p_group and user_id = auth.uid() and role = 'leader')
$$;

-- The leader or a vice lead. Every leader function, policy and storage policy calls this, so all follow.
create or replace function public.is_leader(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where group_id = p_group and user_id = auth.uid() and role in ('leader', 'vice_lead'))
$$;

-- A vice lead may not change the leader's level or days; the leader may change his own.
create or replace function public.guard_leader_target(p_group uuid, p_user uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from memberships where group_id = p_group and user_id = p_user and role = 'leader')
     and not is_group_leader(p_group) then
    raise exception 'the vice lead cannot change the leader''s level or days' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.guard_leader_target(uuid, uuid) from public, anon, authenticated;

-- The leader makes a member a vice lead (p_on) or returns a vice lead to member. Level and plans are untouched.
create or replace function public.set_vice_lead(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); r member_role;
begin
  if g is null or not is_group_leader(g) then
    raise exception 'only the group leader can do this' using errcode = '42501';
  end if;
  select m.role into r from memberships m where m.group_id = g and m.user_id = p_user for update;
  if not found then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  if r = 'leader' then raise exception 'the leader cannot be the vice lead' using errcode = 'P0001'; end if;
  if p_on and r = 'vice_lead' then raise exception 'already the vice lead' using errcode = 'P0001'; end if;
  if not p_on and r <> 'vice_lead' then raise exception 'not the vice lead' using errcode = 'P0001'; end if;
  update memberships set role = case when p_on then 'vice_lead'::member_role else 'member'::member_role end
   where group_id = g and user_id = p_user;
end $$;
revoke execute on function public.set_vice_lead(uuid, boolean) from public, anon;
grant execute on function public.set_vice_lead(uuid, boolean) to authenticated;

-- As in 20261128000100, plus the guard.
create or replace function public.set_level(p_user uuid, p_level public.member_level) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  perform guard_leader_target(g, p_user);
  update memberships set level = p_level where group_id = g and user_id = p_user;
  if not found then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
end $$;

-- As in 20261128000300, plus the guard. p_days = null returns the member to the level default.
create or replace function public.leader_set_training_days(p_user uuid, p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  if group_of(p_user) is distinct from g then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  perform guard_leader_target(g, p_user);
  if p_days is not null then perform check_weekdays(p_days); end if;
  insert into member_plans (group_id, user_id, weekdays, to_default, effective_from, set_by)
  values (g, p_user, p_days, p_days is null, app_today(), auth.uid())
  on conflict (user_id, effective_from) do update
    set weekdays = excluded.weekdays, to_default = excluded.to_default, set_by = excluded.set_by;
  delete from member_plans where user_id = p_user and effective_from > app_today();
end $$;

-- Same as 20261128001500, plus the role so Từng thành viên can mark vice leads. The return type changes, so drop first.
drop function public.member_schedule_overview();
create function public.member_schedule_overview()
returns table (
  user_id uuid, name text, level public.member_level, days smallint[],
  own_plan boolean, self_managed boolean, pending_from date, role public.member_role
)
language plpgsql stable security definer set search_path = public as $$
declare g uuid := require_leader(); today date := app_today();
begin
  return query
    select m.user_id, p.display_name, m.level,
           case when not active.to_default then active.weekdays else lp.weekdays end,
           coalesce(not active.to_default, false),
           coalesce(not active.to_default and active.set_by = m.user_id and m.role <> 'leader', false),
           pending.effective_from,
           m.role
      from memberships m
      join profiles p on p.id = m.user_id
      join level_plans lp on lp.group_id = m.group_id and lp.level = m.level
      left join lateral (
        select mp.weekdays, mp.to_default, mp.set_by
          from member_plans mp
         where mp.user_id = m.user_id and mp.effective_from <= today
         order by mp.effective_from desc limit 1
      ) active on true
      left join lateral (
        select min(mp.effective_from) as effective_from
          from member_plans mp
         where mp.user_id = m.user_id and mp.effective_from > today
      ) pending on true
     where m.group_id = g
     order by (m.role = 'leader') desc, m.joined_at, p.display_name;
end $$;
```

**Data model**

| Object | Change |
|---|---|
| `member_role` | `('leader', 'member', 'vice_lead')` |
| indexes | none added; `memberships_one_leader` unchanged; any number of vice leads (Q4) |

**Functions**

| Function | Arguments → return | Errors (message · code · when) | Who may call |
|---|---|---|---|
| `is_leader(p_group uuid)` | → boolean | none | used by functions and policies; true for the leader and every vice lead |
| `is_group_leader(p_group uuid)` | → boolean | none | used by `set_vice_lead`, `guard_leader_target`; true for the leader only |
| `guard_leader_target(p_group uuid, p_user uuid)` | → void | `the vice lead cannot change the leader's level or days` · 42501 · target is the leader, caller is not | revoked from app roles; called inside `set_level` and `leader_set_training_days` |
| `set_vice_lead(p_user uuid, p_on boolean)` | → void | `only the group leader can do this` · 42501 · caller not the leader (member, vice lead, no group) | `authenticated`; only the leader gets past the first check |
| | | `not a member of your group` · P0001 · target in another group, in no group, or unknown | |
| | | `the leader cannot be the vice lead` · P0001 · target is the leader | |
| | | `already the vice lead` · P0001 · `p_on` and the target is already a vice lead | |
| | | `not the vice lead` · P0001 · `not p_on` and the target is not a vice lead | |
| `set_level(p_user, p_level)` | → void | existing errors, plus the guard's | leader (anyone), vice lead (anyone but the leader) |
| `leader_set_training_days(p_user, p_days)` | → void | existing errors, plus the guard's | leader (anyone), vice lead (anyone but the leader) |
| `member_schedule_overview()` | → rows `(user_id, name, level, days, own_plan, self_managed, pending_from, role)` | `only the leader can do this` · 42501 · caller not leader or vice lead | leader, vice leads |
| the other functions in the proposal's table | unchanged | `only the leader can do this` · 42501 · caller neither leader nor vice lead | leader, vice leads |
| `hand_over_leader` | unchanged | `permission denied for function hand_over_leader` for every app role | the database owner only; other vice leads keep their role |

**Policies.** The text is unchanged; behaviour widens through `is_leader`.

| Policy | May | May not |
|---|---|---|
| `invites_read` on `invites` | leader, vice leads of the group | members, other groups |
| `photos_read` on `photos` (kinds `challenge_before`, `challenge_after`) | owner, leader, vice leads (Q6) | other members |
| storage "challenge photos: owner or leader read" | owner, leader, vice leads (Q6) | other members |
| storage "group media: leader deletes group cover" | leader, vice leads | members |
| `memberships` | no write policy, as today: roles change only through `set_vice_lead` and `hand_over_leader` (security definer) | any direct `update` from a client |

### Client API

| Method (`Api` in `shared/api/types.ts`) | RPC | Notes |
|---|---|---|
| `setViceLead(userId: string, on: boolean): Promise<void>` | `set_vice_lead { p_user, p_on }` | new; in `supabaseApi.ts`, `local/localApi.ts`, `test/fakeApi.ts` (`vi.fn(async () => undefined)`) |
| `memberSchedules(): Promise<MemberSchedule[]>` | `member_schedule_overview` | `MemberSchedule` gains a required `role: Role` |
| `me(): Promise<Me \| null>` | unchanged | `Me['role']` becomes `Role` |
| `setLevel`, `leaderSetTrainingDays` | unchanged | may now reject with the Q10 message |

Types:
- `export type Role = 'leader' | 'vice_lead' | 'member';` in `types.ts`, used by `Me.role` and `MemberSchedule.role`.
- `trialMembers()` in `local/localApi.ts` returns `{ current, members: Array<{ id; name; role: Role }> }`. It reads roles with `db.admin('select user_id::text as id, role::text as role from public.memberships')` and drops the `leader` boolean.
- The stub in `local/disabled.ts` gets the same type.

`shared/roles.ts` (new, exact):

```ts
import type { Role } from './api/types';

/** The leader or a vice lead: may use every leader screen and control (change vice-lead). */
export const leads = (role: Role | undefined | null): boolean => role === 'leader' || role === 'vice_lead';

/** The role shown before the level on Tôi and on the Lịch shortcut; members show none. */
export const ROLE_LABEL: Record<Role, string | null> = { leader: 'Trưởng nhóm', vice_lead: 'Vice lead', member: null };
```

`shared/labels.ts` `errorText`:
- Insert these lines first, before the `expired` line:

  ```ts
  if (m.includes("cannot change the leader's level or days")) return 'Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.';
  if (m.includes('only the group leader')) return 'Chỉ trưởng nhóm làm được việc này.';
  ```

- Change the `only the leader` line to return `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`
- `already the vice lead`, `not the vice lead` and `the leader cannot be the vice lead` come only from a stale screen. They fall back to `Có lỗi xảy ra, thử lại sau nhé.`, and the mutation's `onSettled` refetch corrects the screen.

### UI per touched screen

| Screen (file) | Change | States |
|---|---|---|
| Shell (`app/App.tsx`) | `const leader = leads(me.data?.role)`: Giao bài tab, its dot, `planOverview` enabled | **Loading:** as today. **Role change:** tabs follow the next `me` read (focus, tab switch after 30 s, reload). **Hash `#assign` without the role:** renders `AssignScreen`'s text |
| Giao bài (`features/assignments/AssignScreen.tsx`) | **Guard:** `!leads(me.data.role)` returns `<div className="screen"><p className="muted">Chỉ trưởng nhóm và vice lead giao bài.</p></div>` (D2). **Draft:** a `useEffect` placed before the first early return calls `forgetWork(qc)` when `me.data && !leads(me.data.role)` (Q8) | **Save after the role is lost:** the existing error path shows `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` (`role="alert"`) and keeps the editor. **Unsaved input on tab switch and sign-out:** unchanged `keptWork` behaviour, for vice leads too |
| Từng thành viên list (`features/assignments/MembersPanel.tsx` › `MemberScheduleRow`) | after `<b>{member.name}</b>` add `{member.role === 'vice_lead' && <span className="small muted"> · Vice lead</span>}` | **Loading** `Đang tải…` and **error** alert, as today. **A vice lead changing the leader's level or days:** the existing row alert shows `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`, and the values stay |
| Member detail (`MembersPanel.tsx` › `MemberDetailView`) | **Reads** `useMe()`. **Shown when** `me.data?.role === 'leader' && member.role !== 'leader'`: a new row under the level row in the same Panel, `<ActionButton type="button" className="btn" disabled={vice.isPending} onClick={() => vice.mutate(member.role !== 'vice_lead')}>{member.role === 'vice_lead' ? 'Thôi vice lead' : 'Đặt làm vice lead'}</ActionButton>`. **Mutation:** `vice = useMutation({ mutationFn: (on: boolean) => api.setViceLead(member.user_id, on), onSettled: () => qc.invalidateQueries() })`. **Error:** `<p className="err" role="alert">{errorText(vice.error)}</p>` under it | **Saving:** disabled, with no confirm (Q5). **Hidden:** for vice leads (Q2) and on the leader's own detail. **Label:** flips when `member-schedules` refetches; `invalidateQueries()` with no filter also refetches `trial-members`. **Vice lead on the leader's detail:** a level change shows the Q10 text in the existing `level.error` alert |
| Lịch (`features/calendar/CalendarScreen.tsx`) | `leaderLink` uses `leads(me.data?.role)`; the shortcut's `<span className="lab">` shows `ROLE_LABEL[me.data.role]`; the member reminder (`role === 'member'`) is unchanged | as today |
| Tôi (`features/profile/ProfileScreen.tsx`) | level line `{ROLE_LABEL[me.role] && `${ROLE_LABEL[me.role]} · `}Nhóm {LEVEL_NAME[me.level]}` | as today |
| Notification settings (`features/profile/NotificationSettings.tsx`) | `khi trưởng nhóm giao hoặc sửa bài riêng cho bạn` → `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn` | as today |
| Tập chung (`features/park-sessions/SessionsScreen.tsx`) | `const leader = leads(me.data?.role)` | as today |
| Nhóm cover (`features/community/GroupScreen.tsx`) | `PhotoPicker` condition uses `leads(me.data?.role)` | as today |
| Cover photo view (`shared/PhotoParts.tsx`) | `canDelete` for `cover` uses `leads(me.data.role)` | as today (`Gỡ ảnh bìa` → `Xác nhận xóa`) |
| Challenges (`features/community/Challenges.tsx`) | `const leader = leads(me.data?.role)` (create); `participantPhotos` `enabled: commit && leads(me.data?.role)`; join text → `Nộp ảnh trước khi bắt đầu. Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.`; before-photo label → `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem` (Q6) | as today |
| Trial picker (`app/TrialBar.tsx`) | option suffix: `leader` → ` (trưởng nhóm)`, `vice_lead` → ` (vice lead)`, otherwise none | refreshes after appointing (invalidate) |

### Seed and trial data

None (Q9). Trial mode shows a vice lead once the viewer, as Phi Le, appoints one in Từng thành viên; the e2e journey below does exactly that. The prototype seed `ver` stays 13.

### Prototype (`[proto]`)

Changes in `prototype/index.html`:
- `isLeader` (the line `const isLeader=`) accepts `vice_lead`.
- The member detail gains `Đặt làm vice lead` / `Thôi vice lead` for the leader, and the list shows `· Vice lead` after the name.
- The profile and Lịch labels read `Vice lead` for a vice lead.
- The trial picker gets ` (vice lead)`.
- `Ảnh chỉ bạn và anh Phi Le xem được` becomes `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được` (Q6).

Then run `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype` and `npm run visual:compare -w @calis/web -- --workers=1`. The last one times out on this Mac (CLAUDE.md, environmental); record that.

## Module map

There are six parts in two waves. Within a wave, parts touch disjoint files.
- **Wave 1:** A, B and F run in parallel.
- **Wave 2:** C, D and E start once A and B are merged into `change/vice-lead`. They need `roles.ts`, the types, `fakeApi` and the migrations.

**Part A `[db]`** (imitate `supabase/tests/membership.test.ts` and `supabase/tests/fixtures.ts` `setupGroup`)
- Create `supabase/migrations/20261128002300_vice_lead_role.sql` and `supabase/migrations/20261128002400_vice_lead.sql`, exactly as in the Contract.
- Create `supabase/tests/vice-lead.test.ts`:
  - Header: `// spec: openspec/changes/vice-lead/specs (membership: One leader per group, Invite codes, Levels, Leader appoints the vice lead, Vice lead cannot hand over the leader role; workout-library; workout-assignment; park-sessions; challenges: Photo privacy, Creating challenges; community; daily-log; profile; training-calendar; notifications) — change vice-lead`.
  - Local helper `appoint(db, leader, user)` = `db.as(leader, 'select public.set_vice_lead($1, true)', [user])`.
  - Use `setupGroup()` and `group.member('Đông', 'mid')` etc. No mocks.
  - Read dates as `::text`: the PGlite harness has no date parser.
- Edit only describe labels in four existing test files:
  - `supabase/tests/training-calendar.test.ts`: `'Requirement: Leader override'` → `'Requirement: Leader and vice lead override'`
  - `supabase/tests/daily-log.test.ts`: `Leader sees skips` → `Leader and vice lead see skips`
  - `supabase/tests/community-profile.test.ts`, both occurrences: `Leader member view` → `Leader and vice lead member view`
  - `supabase/tests/workouts.test.ts`: `Library is leader-managed` → `Library is managed by the leader and the vice lead`, and `Only the leader assigns` → `Only the leader and the vice lead assign`
- Commands: `npm test -w @calis/db -- tests/vice-lead.test.ts tests/membership.test.ts tests/training-calendar.test.ts`, then the other relabelled files.

**Part B `[ui]` contract and shell** (imitate `apps/web/src/app/app.test.tsx` for the new App test)
- Create `apps/web/src/shared/roles.ts` and `apps/web/src/app/vice-lead.test.tsx`.
- Edit:
  - `apps/web/src/shared/api/types.ts`
  - `apps/web/src/shared/api/supabaseApi.ts`
  - `apps/web/src/shared/api/local/localApi.ts` (`setViceLead`, `trialMembers`)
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
  - `apps/web/src/features/assignments/members.test.tsx`
  - `apps/web/src/features/calendar/calendar.test.tsx`
  - `apps/web/src/features/profile/profile.test.tsx`
  - `apps/web/src/features/profile/notifications.test.tsx`
- `fakeApi.ts`:
  - add `export const dong: Me = { ...leo, id: 'dong', name: 'Đông', level: 'mid', role: 'vice_lead' };`
  - add `setViceLead: vi.fn(async () => undefined)` next to `setLevel`.
- `assign.test.tsx`:
  - The existing test that expects `Chỉ trưởng nhóm giao bài.` now expects `Chỉ trưởng nhóm và vice lead giao bài.`; rename it "Giao bài without the role says who assigns".
  - Add `role: 'member'` to the `MEMBERS` fixture mapping (`memberSchedules` mock).
  - Add "Saving after losing the role is rejected and keeps the draft" (`fakeApi(dong)`, `assignWorkout` rejects `new Error('only the leader can do this')`) and "Vice lead keeps a draft across tabs".
- `members.test.tsx`: only add `role: 'member'` to its two `memberSchedules` fixtures. Its new tests are Part D's.
- `vice-lead.test.tsx` renders `<App />`:
  - Mocks, exactly as in `app.test.tsx`: `vi.mock('../shared/api', () => ({ trial: false, configured: true, get api() { return h.api; } }))`, `vi.mock('./TrialBar', () => ({ TrialWho: () => null }))`, and `vi.mock('../shared/ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge)`. The tree reads `trial`, `configured` and `api` from `shared/api`.
  - Simulate the role read with `act(() => { focusManager.setFocused(false); focusManager.setFocused(true); })` from `@tanstack/react-query`.
- Commands: `npm test -w @calis/web -- src/app src/features/assignments/assign.test.tsx src/features/calendar src/features/profile`, then `npm run typecheck`.

**Part C `[ui]` sessions, group, challenges** (imitate `features/park-sessions/sessions.test.tsx` and `features/community/photos.test.tsx`)
- Edit:
  - `apps/web/src/features/park-sessions/SessionsScreen.tsx`
  - `apps/web/src/features/community/GroupScreen.tsx`
  - `apps/web/src/features/community/Challenges.tsx`
  - `apps/web/src/shared/PhotoParts.tsx`
  - `apps/web/src/features/park-sessions/sessions.test.tsx`
  - `apps/web/src/features/community/group.test.tsx`
  - `apps/web/src/features/community/photos.test.tsx`
  - `apps/web/src/features/community/checkin-grid.test.tsx`
- Mocks: as in each file today (`vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`). Use `fakeApi(dong)` from `test/fakeApi.ts`.
- Command: `npm test -w @calis/web -- src/features/park-sessions src/features/community`.

**Part D `[ui]` Từng thành viên** (imitate `features/assignments/members.test.tsx` `membersTab()`)
- Edit `apps/web/src/features/assignments/MembersPanel.tsx` and `apps/web/src/features/assignments/members.test.tsx`.
- Mocks: the rendered `AssignScreen` tree reads only `api` (`vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`, as today).
- `api` methods it calls, all from `fakeApi`:
  - members: `me`, `memberSchedules`, `memberDetail`, `levelPlans`, `activeInvite`, `setLevel`, `leaderSetTrainingDays`, `setLevelPlan`, `createInvite`, `setViceLead`;
  - `AssignScreen`'s own: `planOverview`, `assignmentOverview`, `lessons`, `combos`, `exercises`, `roster`, `today`.
- For the flip tests, `memberSchedules` uses `mockResolvedValueOnce` (Đông `member`), then `mockResolvedValue` (Đông `vice_lead`).
- Command: `npm test -w @calis/web -- src/features/assignments/members.test.tsx`.

**Part E `[e2e]`** (imitate the leader journey at the top of `apps/web/e2e/journeys.spec.ts`)
- Edit `apps/web/e2e/journeys.spec.ts`: add the test "Trial picker marks the vice lead":
  1. Select `Phi Le (trưởng nhóm)` in the picker.
  2. Go to `#assign`, press `Thành viên`, then the button `Xem hồ sơ Đông`.
  3. Press `Đặt làm vice lead`; expect the button `Thôi vice lead`.
  4. Select `Đông (vice lead)`.
  5. Expect the nav tab `Giao bài`, and on `#me` the text `Vice lead · Nhóm Trung cấp`.
- Command: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts`.

**Part F `[proto]`**
- Edit `prototype/index.html`; the rebuilt outputs are `demo/index.html` and `prototype/chakra/dist/` (see Contract › Prototype).

**Docs (TL at close):**
- `knowledge/product/roles.md`: add a vice lead column.
- `knowledge/decisions/privacy.md`: Q6.
- `knowledge/domain/glossary.md`: `Vice lead`.
- `knowledge/decisions/vice-lead.md`: the stakeholder's answers.
- `knowledge/decisions/vice-lead-permissions.md`: status → `stable`.
- `knowledge/product/overview.md`, `knowledge/log.md`.
- `docs/ui-spec.md`: the Giao bài member detail button.
- `README.md`: the operations steps below.

## Test strategy

Each test carries its scenario's exact name. Scenarios already in the baseline keep their existing tests unless they are listed here.
- DB = `supabase/tests/vice-lead.test.ts`
- App = `apps/web/src/app/vice-lead.test.tsx`
- E2E = `apps/web/e2e/journeys.spec.ts`
- Other files are named in the table.

| Scenario | Layer | How |
|---|---|---|
| Appointing a vice lead keeps one leader | DB | `count(*) where role='leader'` = 1; Đông is `vice_lead` |
| Vice lead creates an invite code · Vice lead sees the current invite code | DB | `create_invite` as Đông; the earlier code's `join_group` raises; `active_invite()` as Đông returns Phi Le's code |
| Vice lead changes a level | DB | `set_level` as Đông on Leo |
| Vice lead cannot change the leader's level · Leader still changes his own level | DB, `members.test.tsx` | DB: as Đông `rejects(..., "cannot change the leader's level or days")`, Phi Le still `adv`; as Phi Le on himself → `mid`. UI: `fakeApi(dong)`, `setLevel` rejects with that message on Phi Le's row → alert `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` |
| Vice lead cannot change the leader's days · Leader still overrides his own days | DB | `leader_set_training_days` as Đông on Phi Le with `{2,6}` and with `null` both raise, and the overview days are unchanged; as Phi Le on himself → changes from today |
| Leader makes a member the vice lead · Leader returns the vice lead to member · Appointing keeps the level and training days | DB | `set_vice_lead` true, then false; `level` and `member_schedule_overview.days` unchanged |
| A member cannot appoint a vice lead · A vice lead cannot change who is vice lead | DB | `rejects(..., 'only the group leader')`; roles unchanged |
| Leader cannot make themselves the vice lead · Appointing someone outside the group is rejected · Appointing the current vice lead again is rejected · Returning someone who is not vice lead is rejected | DB | `the leader cannot be the vice lead`; `not a member of your group` (a second group via `bootstrap_group`, and an account with no group); `already the vice lead`; `not the vice lead` |
| Several vice leads at once | DB | appoint Đông, then Leo → both `vice_lead`; one `leader` |
| Group without a vice lead · Returned vice lead loses the leader's functions | DB | Leo's `assign_workout` raises `only the leader`, Phi Le's succeeds; after the return, Đông's `assign_workout` and `create_invite` raise |
| Vice lead cannot hand over the leader role · Handover to the vice lead makes them the leader · Handover to someone else keeps the vice lead | DB | as Đông `rejects(..., 'permission denied')`; `db.admin` handover to Đông with Becky a vice lead → Đông `leader`, Phi Le `member`, Becky `vice_lead`; handover to Leo → Đông still `vice_lead` |
| Vice lead manages lessons and combos · Vice lead cannot reuse a combo code | DB | `save_combo`, `save_lesson`, `duplicate_lesson`, `delete_lesson`; a second `5md` raises, as in `workouts.test.ts` |
| Vice lead assigns a level workout · Vice lead cannot assign a day in the past · Vice lead deletes a workout · Vice lead sees the plan · Last save wins between leader and vice lead | DB | `assign_workout`; a past day raises; `delete_assignment`; `assignment_overview` rows; Phi Le then Đông assign mid tomorrow → one assignment, `created_by` = Đông |
| Personal workout from the vice lead names the vice lead · Session cancelled by the vice lead | DB | queued payload `from` = `Đông` with two `days`; cancel payload reason `Trời mưa` (imitate the queue reads in `challenges-notifications.test.ts`) |
| Vice lead changes the fixed schedule · Vice lead adds a session · Vice lead cancels a session with a reason · Vice lead cannot cancel without a reason · Vice lead restores a session · Member cannot add a session · Member cannot cancel a session | DB | the park-session functions as Đông and as Leo |
| Vice lead creates a challenge · Member cannot create a challenge · Vice lead sees commitment photos · A member still sees only their own commitment photos | DB | `create_challenge`; `challenge_participant_photos` and `select from photos` as Đông and as Becky |
| Vice lead sets the group cover · Vice lead removes the group cover · A member cannot set the cover · A member cannot remove the cover | DB + M1 | `add_photo('cover', …)` and `group_photo_delete_target` as Đông and as Leo; the storage half is M1 |
| Skip shown to the vice lead · Member cannot read the day's skips | DB | `day_skips` as Đông, as Becky |
| Vice lead sees a member's attendance · Vice lead sees a member's recent skips · Strength Score of a private member is hidden from the vice lead · Member cannot read another member's attendance | DB | `attendance`, `member_skips`, `strength_score` (null for `privacy = 'private'`) as Đông, as Becky |
| Vice lead sets a level's default days · Member cannot set a level's default days · Vice lead overrides a member's days · Vice lead sees every member's schedule · Vice lead's own days show as self-chosen | DB | `set_level_plan`; `leader_set_training_days` on Leo; the overview as Đông lists everyone with `role`; Đông's `set_my_training_days` takes effect tomorrow, so `db.setToday` the next day, then his row has `self_managed = true` and sorts after Phi Le by `joined_at` |
| Vice lead sees the Giao bài tab · Role read after losing the role removes Giao bài · Reload after losing the role hides Giao bài · Appointed while the app is open | App | `me` → `dong`: the nav has `Giao bài`. `me` switches to a member, then focus: no `Giao bài` tab, `#assign` shows `Chỉ trưởng nhóm và vice lead giao bài.` with no editor, and sign-out asks nothing. A fresh render as a member: four tabs. `leo`, then `{ ...leo, role: 'vice_lead' }` and focus: `Giao bài` appears |
| Refused leader function shows the leader or vice lead message | `sessions.test.tsx` | `fakeApi(dong)`; `cancelSession` rejects `only the leader can do this` → alert `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` |
| Giao bài without the role says who assigns · Saving after losing the role is rejected and keeps the draft · Vice lead keeps a draft across tabs | `assign.test.tsx` | see Part B |
| Vice lead sign-out with an unsaved workout asks first · Vice lead's Tôi tab says Vice lead · Leader's Tôi tab still says Trưởng nhóm · Returned vice lead shows no role label | `profile.test.tsx` | `fakeApi(dong)` with a kept draft (imitate the leader sign-out test there); the level line texts |
| Vice lead sees the Lịch shortcut to Giao bài · Vice lead's Lịch shortcut says Vice lead | `calendar.test.tsx` | `fakeApi(dong)`: link `Giao bài · hôm nay`, label `Vice lead`, no member reminder |
| Notification settings name the vice lead | `notifications.test.tsx` | state `off`; the text contains `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn` |
| Vice lead sees the session controls | `sessions.test.tsx` | `fakeApi(dong)`: `+ Thêm buổi`, the schedule settings, `Hủy buổi`, `Khôi phục` |
| Vice lead sees challenge creation and the cover control · Vice lead sees the cover removal in the photo view · A member still sees no leader controls | `group.test.tsx`, `photos.test.tsx` | `+ Tạo challenge`, `Đổi ảnh`, `Gỡ ảnh bìa`; `fakeApi(leo)` sees none of them |
| Join section names who sees the photos | `group.test.tsx` | the two Q6 texts |
| Vice lead who has not joined sees no grid | `checkin-grid.test.tsx` | `fakeApi(dong)`, `joined: false` → no list `Ngày check-in` |
| Leader appoints from the member detail · Leader returns the vice lead from the member detail · The appoint button is disabled while it saves · Leader sees who the vice leads are · No appoint button on the leader's own detail · Vice lead sees no appoint button · Appointing refused by the database shows the leader-only message | `members.test.tsx` | `setViceLead` called with `('dong', true)`; the label flips after the refetch; a never-resolving promise → disabled; rows of Đông and Leo read `Vice lead`, Becky's and Phi Le's do not; `fakeApi(dong)` → no button; `setViceLead` rejects `only the group leader can do this` → alert `Chỉ trưởng nhóm làm được việc này.` |
| Trial picker marks the vice lead | E2E | Part E |

SA check, 2026-12-23: both migrations ran in PGlite on top of all existing migrations, using a scratch script that does what the harness does. Results:
- Appointing Đông, then Leo → both succeed (Q4).
- Đông again → `already the vice lead`.
- Phi Le appointing himself → `the leader cannot be the vice lead`.
- Đông appointing → `only the group leader can do this`.
- Returning Becky (not a vice lead) → `not the vice lead`.
- As Đông on Phi Le: `set_level`, `leader_set_training_days` with days, and with `null` → each `the vice lead cannot change the leader's level or days`.
- As Đông on Becky, and on Leo (a vice lead) → allowed. As Phi Le on himself → allowed.
- `set_level_plan` as Đông → allowed.
- Calling `guard_leader_target` directly as a member → `permission denied`.
- `member_schedule_overview` returns the role.
- Owner handover to Đông → Đông `leader`, Phi Le `member`, Leo still `vice_lead`.

**M1 (manual, by design):** the storage half of "Vice lead removes the group cover" and "Vice lead sees commitment photos".
- Why manual: the storage policies live in `supabase_only` migrations that PGlite does not load.
- Check on `calis-dev` after `supabase db push`:
  1. Appoint a test account as vice lead.
  2. Remove the cover in the app; the object is gone from bucket `group-media`.
  3. Open a member's commit-challenge before photo; the image loads (a signed URL from `challenge-photos`).
  4. As a plain member, the same request is denied.

Layout: the existing `layout.spec.ts` row `Giao bài, thành viên` now includes the new button, checked at 360px with the 44px probe. The TL checks Từng thành viên, Tôi and Lịch at 320–1280px in light and dark.

Full gate: `npm run check`, then `npm run e2e -w @calis/web -- --workers=1`.

## Risks / Trade-offs

- [`is_leader` now means "leader or vice lead"; a future leader-only rule written with it would let vice leads in] → its comment says so, and `is_group_leader` exists. Recorded in `knowledge/decisions/vice-lead-permissions.md`.
- [A new enum value used in the same transaction] → two migration files (D1). PGlite and `supabase db push` both run each file in its own transaction.
- [An old cached client typed `role: 'leader' | 'member'` meets `vice_lead`] → it treats the vice lead as a member: no Giao bài, nothing breaks. The PWA updates on the next load.
- [Several vice leads and the leader edit the same day] → the last save wins with no warning (D3), as stated in the spec.
- [A vice lead changes the default days of the leader's level through `set_level_plan`] → allowed; stakeholder decision 2026-12-23 ("Cho phép"). Q10 covers only the leader's own level and plan; the leader keeps control by setting his own plan.
- [The trial picker's `trial-members` query has `staleTime: Infinity` and survives a member switch] → the appoint mutation's `invalidateQueries()` with no filter refetches it.
- [The 13 assertions on `only the leader`] → the database message is unchanged; only the Vietnamese text changes, and `assign.test.tsx`'s old text is updated in Part B.

## Migration Plan

1. Merge the change; `npm run check`.
2. Run `supabase db push --remote=ofhttmwfnhuoyytzirlq --dry-run`, then without `--dry-run`, before pushing `main`: pushing `main` deploys the web (CLAUDE.md › Git). Ask the stakeholder first.
3. Push `main` (asked); Cloudflare Pages deploys the web.
4. Operations, in order (also in `README.md` at close). No database step is needed (Q1).
   1. The stand-in signs in with Google and joins with a code Phi Le creates.
   2. Phi Le opens Giao bài › Thành viên › that person › `Đặt làm vice lead`.
5. Rollback: a new migration that:
   - runs `update public.memberships set role = 'member' where role = 'vice_lead';`;
   - restores `is_leader` with `role = 'leader'`;
   - restores `set_level` and `leader_set_training_days` from their original migrations;
   - drops `set_vice_lead`, `guard_leader_target` and `is_group_leader`.

   The enum value stays, because Postgres cannot drop one. The old web treats any leftover `vice_lead` as a member.

## Open Questions

None, approved 2026-12-23. Answers:

| Q | Answer | Where it lands |
|---|---|---|
| Q1 | the leader, in the app | D4, Part D, Migration Plan step 4 |
| Q2 | vice leads do not appoint or return anyone | `is_group_leader` in `set_vice_lead`; the control is hidden for vice leads |
| Q3 | `Vice lead` | `ROLE_LABEL`, the TrialBar suffix `(vice lead)`, the buttons `Đặt làm vice lead` / `Thôi vice lead`, the row mark `Vice lead`, the prototype |
| Q4 | no limit | no index and no count check; only "already the vice lead" is rejected |
| Q5 | member detail, applied at once with no confirm | Part D |
| Q6 | yes | the widened `is_leader` reaches the photo policies; the Challenges texts |
| Q7 | like a member | `member_schedule_overview` order and `self_managed` unchanged |
| Q8 | (a) | D7 `forgetWork` effect |
| Q9 | no seed | no seed or prototype `ver` change |
| Q10 | no; text `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` | D3 `guard_leader_target` in `set_level` and `leader_set_training_days`; the `errorText` line |
| D1–D3 | confirmed, with "vice lead" in the texts | D8; UI table; Risks |
| Level defaults (asked after GATE 1, 2026-12-23) | allowed ("Cho phép"): a vice lead may set a level's default days, the leader's level included, so the days of a leader without his own plan can change | D3: `set_level_plan` unchanged and unguarded; no spec change |
