# FB-1 · Migration: edit, delete, cancel and the cancelled state
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [db] · Tasks: 1.1–1.4 · Depends on: none
## Goal
Write the one migration that holds every rule of this change (columns, lock helper, `update_challenge`, `delete_challenge`, `cancel_challenge`, the seven replaced functions, `challenge_commit_progress`), proven by a first test file on the permission and cancel rules.
## Scenarios (test names, exact)
- **Member edit is refused by the database** (specs/challenges/spec.md) · new
  - **WHEN** Leo, a member, sends a new name for "Không bỏ buổi" to the database
  - **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the name is unchanged
- **Member delete is refused by the database** (specs/challenges/spec.md) · new
  - **WHEN** Leo, a member, sends a delete of "Không bỏ buổi" to the database
  - **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the challenge still exists
- **Member cancel is refused by the database** (specs/challenges/spec.md) · new
  - **WHEN** Leo, a member, sends a cancel of the running "Core 30 ngày" to the database
  - **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the challenge is still running
- **Database refuses cancelling an upcoming challenge** (specs/challenges/spec.md) · new
  - **GIVEN** "Không bỏ buổi" starts in 7 days
  - **WHEN** a cancel of it is sent to the database
  - **THEN** the request is refused with `Chỉ hủy được challenge đang chạy.` and the challenge is not cancelled
- **Database refuses cancelling an ended challenge** (specs/challenges/spec.md) · new
  - **GIVEN** "Squat 3.000" has ended
  - **WHEN** a cancel of it is sent to the database
  - **THEN** the request is refused with `Chỉ hủy được challenge đang chạy.` and `Hủy challenge` is not shown on its page
- **Vice lead cancels a running challenge** (specs/challenges/spec.md) · new
  - **GIVEN** Đông is the vice lead and "Chăm chỉ 30 ngày" is running
  - **WHEN** Đông taps `Hủy challenge` and `Xác nhận hủy`
  - **THEN** the challenge is cancelled
- **Cancelling twice** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le and Đông both see the cancel confirmation of "Core 30 ngày" and Đông confirms first
  - **WHEN** Phi Le taps `Xác nhận hủy`
  - **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown, and in the database the cancel day and the canceller stay as Đông's cancel set them

Note: "Database refuses cancelling an ended challenge" also says `Hủy challenge` is not shown on the page of an ended challenge; that half is tested in FB-10 ("Ended challenge shows no edit or delete").

The other database scenarios are proven by FB-7, FB-8 and FB-9 once this card is merged; this card must still make them possible: write the whole migration, not only what these 7 tests touch.
## Contract (copied from design.md, only what this FB needs)
## Contract

### Database: new migration `supabase/migrations/20261128002600_edit_challenge.sql`

Header: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change edit-challenge: edit, delete and cancel a challenge; the cancelled state in every reader.`

The SQL below is the contract. Function bodies not shown are copied unchanged from the migration named.

```sql
alter table public.challenges
  add column version int not null default 0,
  add column cancelled_on date,
  add column cancelled_by uuid references public.profiles (id) on delete set null,
  add constraint challenges_cancel_in_range check (cancelled_on is null or cancelled_on between start_day and end_day);

-- The challenge in the caller's group, locked: for update (edit, delete, cancel) or for share (join, leave, log, after photo).
create function public.lock_challenge(p_id uuid, p_exclusive boolean) returns public.challenges
language plpgsql security definer set search_path = public as $$
declare c challenges;
begin
  if p_exclusive then
    select * into c from challenges where id = p_id and group_id = my_group() for update;
  else
    select * into c from challenges where id = p_id and group_id = my_group() for share;
  end if;
  if not found then raise exception 'challenge not found' using errcode = 'P0002'; end if;
  return c;
end $$;
revoke execute on function public.lock_challenge(uuid, boolean) from public, anon, authenticated;

create function public.refuse_cancelled(c public.challenges) returns void
language plpgsql as $$
begin
  if c.cancelled_on is not null then
    raise exception 'this challenge was cancelled and is not running' using errcode = 'P0001';
  end if;
end $$;
revoke execute on function public.refuse_cancelled(public.challenges) from public, anon, authenticated;
```

**`update_challenge(p_id uuid, p_version int, p jsonb) returns int`** (the new version). `security definer`, `search_path = public`; callable by `authenticated`.
- Keys of `p`, all optional: `name`, `type`, `start_day`, `end_day`, `target`, `team_target`, `min_rate`, `penalty`, `lesson_id`, `exercise_id`, `description`, `reward`. JSON null clears a field.
- Steps, in this order; the first refusal wins:

| # | Step | Refusal (errcode, message) |
|---|---|---|
| 1 | `g := require_leader()` | 42501 `only the leader can do this` (existing) |
| 2 | `c := lock_challenge(p_id, true)` | P0002 `challenge not found` |
| 3 | any key outside the list | 22023 `unknown challenge field <key>` |
| 4 | `refuse_cancelled(c)` | P0001 `this challenge was cancelled and is not running` |
| 5 | `app_today() > c.end_day` | P0001 `an ended challenge cannot be edited` |
| 6 | Build `n` from `c` with each sent key applied (below). `changed` := the fields where `n` is distinct from `c`. If `changed` is empty, return `c.version` (no write, no bump). | |
| 7 | `c.version <> p_version` | P0001 `this challenge was changed by someone else` |
| 8 | `app_today() >= c.start_day` and `changed` has a field outside `name`, `description`, `reward` | P0001 `a started challenge only takes a new name, description or reward` |
| 9 | `type` in `changed` and a member of `c` with `left_at is null` exists | P0001 `members have joined, so the type cannot change` |
| 10 | `start_day` in `changed` and `n.start_day < app_today()` | P0001 `the start day cannot be before today` |
| 11 | `name` in `changed` and `n.name` is null or `''` | P0001 `a challenge needs a name` |
| 12 | `start_day` or `end_day` in `changed` and `n.end_day < n.start_day` | P0001 `the end day cannot be before the start day` |
| 13 | `type` or `target` in `changed`, `n.type = 'consistency'` and (`n.target` is null, `<= 0` or not whole) | P0001 `a consistency challenge needs a target in whole days` (the create message) |
| 14 | `type` or `min_rate` in `changed` and `n.min_rate` outside (0, 1] while `n.type = 'commit'` | P0001 `the minimum rate must be above 0 and at most 1` |
| 15 | `update challenges set <every field> = n.<field>, version = c.version + 1 where id = c.id`; return `c.version + 1` | |

- Building `n` (normalising like the create form and `create_challenge`):
  - `name`: `trim(p->>'name')`.
  - `penalty`, `description`, `reward`: `nullif(trim(p->>k), '')`.
  - `exercise_id`: `nullif(p->>'exercise_id', '')`.
  - `lesson_id`: `nullif(p->>'lesson_id', '')::uuid`.
  - `type`: `::challenge_type`; `start_day`, `end_day`: `::date`; `target`, `team_target`, `min_rate`: `::numeric`.
  - After the keys are applied: `n.min_rate := case when n.type = 'commit' then coalesce(n.min_rate, 0.75) end`.
- Step 6 runs before step 7 on purpose (D2): a stale save that changes nothing is a success.
- Steps 11–14 check only changed fields. A running consistency challenge created before the target rule can still be renamed.
- No notification and no feed event.

**`delete_challenge(p_id uuid) returns void`**, `security definer`:
1. `require_leader()`;
2. `c := lock_challenge(p_id, true)`;
3. `refuse_cancelled(c)`;
4. if `app_today() >= c.start_day`: P0001 `only an upcoming challenge can be deleted`;
5. `delete from feed_events where group_id = c.group_id and kind = 'challenge_rank' and payload->>'challenge_id' = c.id::text` (none by the real path; it keeps the feed clean);
6. `delete from challenges where id = c.id`. Members and entries are removed by `on delete cascade`.

`photos` rows and storage files are not touched (Q2 (a)). No version check (spec: Delete and cancel do not check for edits).

**`cancel_challenge(p_id uuid) returns void`**, `security definer`:
1. `require_leader()`;
2. `c := lock_challenge(p_id, true)`;
3. `refuse_cancelled(c)` (this answers a second cancel and leaves the first one untouched);
4. if `app_today() < c.start_day or app_today() > c.end_day`: P0001 `only a running challenge can be cancelled`;
5. `update challenges set cancelled_on = app_today(), cancelled_by = auth.uid() where id = c.id`. `version` is unchanged.

**Replaced functions (same signatures, same return types):**

| Function | From | Change |
|---|---|---|
| `join_challenge(uuid, uuid)` | `001700:112-123` | `c := lock_challenge(p_id, false)`, then `perform refuse_cancelled(c)`, then the existing ended check, photo check and insert |
| `leave_challenge(uuid)` | `001700:62-71` | `lock_challenge(p_id, false)`, `refuse_cancelled`, then the existing body |
| `log_challenge(uuid, numeric)` | `001700:149-174` | `lock_challenge(p_id, false)` first, `refuse_cancelled`, then the existing body (member row `for update` after the challenge lock) |
| `set_after_photo(uuid, uuid)` | `000700:89-101` | `lock_challenge(p_id, false)`, `refuse_cancelled`, then the existing body |
| `challenge_ranking(uuid)` | `001700:125-147` | divisor `greatest(1, least(app_today(), c.end_day, c.cancelled_on) - c.start_day + 1)` |
| `challenge_days(uuid)` | `002200:3-24` | first `case` branch: `when c.cancelled_on is not null then case when e.day is null then 'missed' else 'done' end` |
| `commit_progress(uuid, uuid)` | `000700:129-146` | `if (challenge_in_my_group(p_id)).cancelled_on is not null then return; end if; return query select * from challenge_commit_progress(p_id, p_user);` |

**New `challenge_commit_progress(p_id uuid, p_user uuid)`**, same `returns table (total int, need int, done int, days_left int, rate numeric, possible boolean, passed boolean, penalised boolean)`, `stable security definer`:
- Not cancelled: the body of `commit_progress` (`000700:132-145`), unchanged.
- Cancelled: `tot`, `nd` and `dn` as today; `elapsed := c.cancelled_on - c.start_day + 1`; returns `tot, nd, dn, 0, dn::numeric / elapsed, dn >= nd, dn >= nd, false`.

Unchanged: `create_challenge`, `challenge_in_my_group`, `challenge_participant_photos`, every policy. RLS: the table stays read-only to clients. The new columns are readable by the group under `challenges_read`; that is fine, since they hold no private data.

### D5. Older builds: `commit_progress` returns no row for a cancelled challenge (CN2, chosen)
The new web reads `challenge_commit_progress`, which has the same columns and the cancelled rules. The old `commit_progress` keeps its signature but returns zero rows when the challenge is cancelled. An older build then hides the whole commit progress block (`supabaseApi.ts:207-208` → `Challenges.tsx:136`): the pill, `Không thể đạt…`, `Chưa đạt. Hình phạt: …` and `Check-in hôm nay` of a commit challenge. A penalty for a cancelled commit challenge therefore never reaches an older build either.
- Consistency challenges in older builds still show `Check-in hôm nay`. The database refuses it with a message the old mapper shows as `Challenge chưa bắt đầu hoặc đã kết thúc.` This is accepted by the spec ("Older app and a cancelled challenge") and covered by M2.
- Cost: one extra function.

Rejected: return truthful rows. Old builds would print `Chưa đạt. Hình phạt: …` after the end day, against "không tính phạt".

### D6. One refusal message for a cancelled challenge, worded for both mappers
`this challenge was cancelled and is not running` (P0001):
- the old mapper hits `not running` (`labels.ts:60`) and shows `Challenge chưa bắt đầu hoặc đã kết thúc.`;
- the new mapper tests `was cancelled` before any other key.

None of the new messages contains an earlier key of the old mapper (`reason`, `before photo`, `only the leader`, `expired`, `has ended`, `not running`), except this one on purpose.
## Files
Create: `supabase/migrations/20261128002600_edit_challenge.sql`, `supabase/tests/edit-challenge-core.test.ts` · Edit: nothing · Touch nothing else.
(Paths of the earlier migrations, for copying bodies: `supabase/migrations/20261128002200_challenge_checkin_grid.sql`, `20261128001700*`, `20261128000700*`; list them with `ls supabase/migrations` and read the version named in the Contract table. The SQL block in the Contract is the contract: copy it, then fill the function bodies from the migration named in each row.)
This card is larger than 150 lines on purpose: it is one SQL file that cannot be split across devs.
## Pattern to follow
`supabase/migrations/20261128002200_challenge_checkin_grid.sql` (function style, `security definer set search_path = public`, `revoke`/`grant` lines). Tests: `supabase/tests/vice-lead.test.ts` (`challenge()` and `beforePhoto()` helpers) and `supabase/tests/challenge-checkin-grid.test.ts`.
## Test setup
- Imports and helpers as in `supabase/tests/vice-lead.test.ts`: `import { afterEach, beforeEach, describe, expect, it } from 'vitest'; import { TestDb, rejects } from './harness'; import { Group, setupGroup } from './fixtures';`. `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`.
- Copy `challenge(type, start, end, extra)` and `beforePhoto(u)` from `vice-lead.test.ts` (they call `create_challenge` as the leader and `add_photo`). Days are strings; build them with a small `day(n)` helper from `TODAY = '2026-11-26'` (`new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)`).
- `g.member('Leo')` adds a member; `g.db.as(userId, sql, params)` runs as that user; `g.db.admin(sql, params)` reads any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day (use it between opening a form, i.e. reading `version`, and saving).
- Appoint Đông as vice lead: `await g.db.as(g.leader, 'select public.set_vice_lead($1, true)', [dong])`.
- Join: `select public.join_challenge($1, $2)` with the challenge id and a before-photo id (null for non-commit); check-in: `select public.log_challenge($1, 1)`; leave: `select public.leave_challenge($1)`; after photo: `select public.set_after_photo($1, $2)`.
- New functions: `select public.update_challenge($1, $2, $3::jsonb)` (id, version, patch), `select public.delete_challenge($1)`, `select public.cancel_challenge($1)`. Read the version with `select version from public.challenges where id = $1` via `g.db.admin`.
- Run time: each test builds a fresh PGlite (slow under load). A timeout is not a verdict: rerun the file alone.

Messages table:
| Spec text (Vietnamese) | Raw database message to assert with `rejects(promise, /…/)` |
|---|---|
| `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` | `only the leader can do this` |
| `Challenge này không còn nữa.` | `challenge not found` |
| `Challenge đã hủy nên không thay đổi được nữa.` | `was cancelled` (full: `this challenge was cancelled and is not running`) |
| `Challenge vừa được người khác sửa. Mở lại để xem bản mới.` | `changed by someone else` |
| `Chỉ hủy được challenge đang chạy.` | `only a running challenge can be cancelled` |
| `Chỉ xóa được challenge chưa bắt đầu.` | `only an upcoming challenge can be deleted` |
| `Challenge đã kết thúc nên không sửa được nữa.` | `an ended challenge cannot be edited` |
| `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` | `a started challenge only takes` |
| `Đã có người tham gia nên không đổi được loại challenge.` | `members have joined, so the type cannot change` |
| `Ngày bắt đầu không được trước hôm nay.` | `the start day cannot be before today` |
| `Challenge cần có tên.` | `a challenge needs a name` |
| `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.` | `a consistency challenge needs a target in whole days` |
The tests assert the raw message (the database speaks English); the Vietnamese texts are the web mapper's job (FB-2 `labels.test.ts`).

Arrangement hints: a running challenge is one whose start day is today or earlier and end day today or later (`challenge('consistency', day(-2), day(10), { target: 5 })`); an upcoming one starts in 7 days; an ended one: create it with start in the future, `g.db.setToday(...)` to after the end day.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-1 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `supabase/tests/edit-challenge-core.test.ts` with the 7 tests named as the scenarios, header `// spec: challenges (Who edits and deletes challenges, Cancelling a running challenge, Cancelling while others act) — change edit-challenge`. Run the file: every test must fail (the functions or columns do not exist yet). Commit: `test(FB-1): permission and cancel rules`
2. Write the migration. Grant `execute` on `update_challenge`, `delete_challenge`, `cancel_challenge`, `challenge_commit_progress` to `authenticated` like the other public functions in `20261128002200`; revoke the two helpers as the Contract says. Replace the seven functions with `create or replace` (same signatures). Run the file until green, then run the regression files below one at a time. Run `npm run typecheck`. Commit: `feat(FB-1): edit, delete and cancel challenges in the database`
## Commands
Test: `npm test -w @calis/db -- tests/edit-challenge-core.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
Regression (one at a time, after the migration is green; they cover the replaced functions): `npm test -w @calis/db -- tests/challenge-checkin-grid.test.ts`, `npm test -w @calis/db -- tests/challenges-notifications.test.ts`, `npm test -w @calis/db -- tests/vice-lead.test.ts`
## Acceptance (QE checks each line)
- [ ] `tests/edit-challenge-core.test.ts` has exactly the 7 tests named above and all pass.
- [ ] The migration file name is `20261128002600_edit_challenge.sql`, starts with the header comment from the Contract and adds a new file only (no earlier migration edited: `git diff --stat change/edit-challenge...HEAD` lists the two created files).
- [ ] The migration creates `lock_challenge`, `refuse_cancelled`, `update_challenge`, `delete_challenge`, `cancel_challenge`, `challenge_commit_progress` and re-creates `join_challenge`, `leave_challenge`, `log_challenge`, `set_after_photo`, `challenge_ranking`, `challenge_days`, `commit_progress` with unchanged signatures (`grep -n "create or replace function public\.\(join_challenge\|leave_challenge\|log_challenge\|set_after_photo\|challenge_ranking\|challenge_days\|commit_progress\)" supabase/migrations/20261128002600_edit_challenge.sql` shows 7 lines).
- [ ] The three regression files pass (a timeout: rerun alone).
- [ ] `npm run typecheck` is green; the test commit comes before the feat commit.
## Rules that apply
- Business rules live in the database; clients call RPCs. "Today" is `app_today()` (Asia/Ho_Chi_Minh).
- Lock order: challenge first (`lock_challenge`), member row second (D4).
- Every replaced function keeps its signature, return type and messages for a challenge that is not cancelled (Migration Plan).
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
