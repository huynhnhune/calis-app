# FB-1 · Vice lead role in the database
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 1.1–1.4 · Depends on: none

## Goal
Add the `vice_lead` role, `set_vice_lead`, the leader-target guard and the widened `is_leader`, with one test file that proves every database scenario.

## Scenarios (test names, exact; all in `supabase/tests/vice-lead.test.ts`, all new)
membership (specs/membership/spec.md)
- Appointing a vice lead keeps one leader
- Vice lead creates an invite code
- Vice lead sees the current invite code
- Vice lead changes a level
- Vice lead cannot change the leader's level
- Leader still changes his own level
- Leader makes a member the vice lead
- Leader returns the vice lead to member
- Appointing keeps the level and training days
- A member cannot appoint a vice lead
- A vice lead cannot change who is vice lead
- Leader cannot make themselves the vice lead
- Appointing someone outside the group is rejected
- Appointing the current vice lead again is rejected
- Returning someone who is not vice lead is rejected
- Several vice leads at once
- Group without a vice lead
- Returned vice lead loses the leader's functions
- Vice lead cannot hand over the leader role
- Handover to the vice lead makes them the leader
- Handover to someone else keeps the vice lead

workout-library (specs/workout-library/spec.md)
- Vice lead manages lessons and combos
- Vice lead cannot reuse a combo code

workout-assignment (specs/workout-assignment/spec.md)
- Vice lead assigns a level workout
- Vice lead cannot assign a day in the past
- Vice lead deletes a workout
- Vice lead sees the plan
- Last save wins between leader and vice lead

notifications (specs/notifications/spec.md)
- Personal workout from the vice lead names the vice lead
- Session cancelled by the vice lead

park-sessions (specs/park-sessions/spec.md)
- Vice lead changes the fixed schedule
- Vice lead adds a session
- Vice lead cancels a session with a reason
- Vice lead cannot cancel without a reason
- Vice lead restores a session
- Member cannot add a session
- Member cannot cancel a session

challenges (specs/challenges/spec.md)
- Vice lead creates a challenge
- Member cannot create a challenge
- Vice lead sees commitment photos
- A member still sees only their own commitment photos

community (specs/community/spec.md; storage half is manual check M1)
- Vice lead sets the group cover
- Vice lead removes the group cover
- A member cannot set the cover
- A member cannot remove the cover

daily-log (specs/daily-log/spec.md)
- Skip shown to the vice lead
- Member cannot read the day's skips

profile (specs/profile/spec.md; database half)
- Vice lead sees a member's attendance
- Vice lead sees a member's recent skips
- Strength Score of a private member is hidden from the vice lead
- Member cannot read another member's attendance

training-calendar (specs/training-calendar/spec.md)
- Vice lead sets a level's default days
- Member cannot set a level's default days
- Vice lead overrides a member's days
- Vice lead cannot change the leader's days
- Leader still overrides his own days
- Vice lead sees every member's schedule
- Vice lead's own days show as self-chosen

This card is above the 1–3 scenario cap by the SA's design (one migration pair, one test file). Group the tests in `describe` blocks per capability.

## Contract (design.md › Contract › Database; the SQL is exact, copy it verbatim)
Migration 1, `supabase/migrations/20261128002300_vice_lead_role.sql`:
```sql
-- Capability: membership (openspec/specs/membership/spec.md). Change vice-lead: the vice lead role.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
alter type public.member_role add value if not exists 'vice_lead';
```
Migration 2, `supabase/migrations/20261128002400_vice_lead.sql`: copy the whole block from `openspec/changes/vice-lead/design.md` under "**Migration 2: `supabase/migrations/20261128002400_vice_lead.sql`** (exact content" (the fenced `sql` block that follows it, from `-- Capability: membership` to the end of `member_schedule_overview`). Do not edit it.

Functions and messages (what the tests assert):
- `set_vice_lead(p_user uuid, p_on boolean)`: `only the group leader can do this` (42501, caller not the leader: member, vice lead, no group); `not a member of your group`; `the leader cannot be the vice lead`; `already the vice lead`; `not the vice lead` (P0001).
- `guard_leader_target`: `the vice lead cannot change the leader's level or days` (42501); revoked from app roles.
- `is_leader(group)` is true for leader and vice leads; `is_group_leader(group)` for the leader only.
- `hand_over_leader` stays owner-only: app roles get `permission denied`.
- `member_schedule_overview()` returns an eighth column `role`.
- Existing leader-only functions still raise `only the leader can do this` for a member.

## Files
Create: `supabase/migrations/20261128002300_vice_lead_role.sql`, `supabase/migrations/20261128002400_vice_lead.sql`, `supabase/tests/vice-lead.test.ts`
Edit (describe labels only, nothing else):
- `supabase/tests/training-calendar.test.ts`: `'Requirement: Leader override'` → `'Requirement: Leader and vice lead override'`
- `supabase/tests/daily-log.test.ts`: `Leader sees skips` → `Leader and vice lead see skips`
- `supabase/tests/community-profile.test.ts`, both occurrences: `Leader member view` → `Leader and vice lead member view`
- `supabase/tests/workouts.test.ts`: `Library is leader-managed` → `Library is managed by the leader and the vice lead`, and `Only the leader assigns` → `Only the leader and the vice lead assign`
Touch nothing else.

## Pattern to follow
`supabase/tests/membership.test.ts` and `supabase/tests/fixtures.ts` (`setupGroup`, `group.member('Đông', 'mid')`). For notification payload reads imitate `supabase/tests/challenges-notifications.test.ts`; for park-session calls imitate `supabase/tests/park-sessions.test.ts`; for combo codes imitate `supabase/tests/workouts.test.ts`.

## Test setup
- No mocks: real PGlite through `setupGroup()`.
- Header line 1 of the new test file: `// spec: openspec/changes/vice-lead/specs (membership: One leader per group, Invite codes, Levels, Leader appoints the vice lead, Vice lead cannot hand over the leader role; workout-library; workout-assignment; park-sessions; challenges: Photo privacy, Creating challenges; community; daily-log; profile; training-calendar; notifications) — change vice-lead`
- Local helper `appoint(db, leader, user)` = `db.as(leader, 'select public.set_vice_lead($1, true)', [user])`.
- Read dates as `::text` (the harness has no date parser).
- Fixture people: Phi Le (leader), Đông (becomes vice lead), Leo, Becky (members). A second group through `bootstrap_group` and an account with no group for "outside the group".
- Handover: `db.admin` runs `hand_over_leader`; app roles must get `permission denied`.
- Storage policies are not loaded by PGlite: test the cover through `add_photo('cover', …)` and `group_photo_delete_target` only.
- Vice lead's own days: Đông's `set_my_training_days` takes effect tomorrow, so `db.setToday` the next day, then his row has `self_managed = true` and sorts after Phi Le.

## Steps
1. Edit the four label files, write the tests named as the scenarios; run them and see them fail (the migrations do not exist yet). Commit: `test(FB-1): vice lead database scenarios`
2. Create the two migrations; run until green. Commit: `feat(FB-1): vice lead role, set_vice_lead and leader guard`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/db -- tests/vice-lead.test.ts tests/membership.test.ts tests/training-calendar.test.ts`, then `npm test -w @calis/db -- tests/daily-log.test.ts tests/community-profile.test.ts tests/workouts.test.ts` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
A timeout on the first test of a file is not a verdict: rerun that file alone.

## Acceptance (QE checks each line)
- [ ] Every scenario name above appears as a test title in `supabase/tests/vice-lead.test.ts` (`grep -c` each) and passes.
- [ ] The two migration files equal design.md's SQL (diff the fenced blocks).
- [ ] The migration file names sort after `20261128002200*` and before any later one (`ls supabase/migrations | tail -4`).
- [ ] The four existing test files differ from `change/vice-lead` only in the describe labels listed (`git diff --stat`, then the diff).
- [ ] Existing `membership`, `training-calendar`, `daily-log`, `community-profile`, `workouts` tests still pass (the 13 assertions on `only the leader` hold).
- [ ] `member_schedule_overview` as Đông lists every member with a `role` column.
- [ ] Calling `guard_leader_target` directly as a member is `permission denied`.

## Notes
- QE round 1 found two extra tests beyond the card's scenarios, kept: `Vice lead sees every member's schedule with the role` and `Member cannot call guard_leader_target directly` (60 tests in the file, 58 are the card's scenarios).

## Rules that apply
- Business rules live in the database; migrations are always new files.
- Every test carries its scenario's exact name; the `test(` commit comes before the `feat(` commit.
- `knowledge/decisions/vice-lead-permissions.md`.
