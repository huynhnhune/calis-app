# FB-9 · Database tests: a cancelled challenge is frozen and keeps its data
Dev: dev-3 · QE: qe-1 · Wave: 2 · Lane: [db] · Tasks: 9.1–9.4 · Depends on: FB-1
## Goal
Prove with database tests that a cancelled challenge refuses every action, keeps its data, stops its shares at the cancel day, penalises nobody, and answers an older app with a text it knows.
## Scenarios (test names, exact)
- **Database refuses a check-in on a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" was cancelled and Nhật had joined it
  - **WHEN** a check-in by Nhật for today is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and no check-in is recorded
- **Database refuses leaving a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Đông had joined it
  - **WHEN** a leave by Đông is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and Đông is still a participant
- **Database refuses an after photo on a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** a commit challenge in its last three days was cancelled and Leo had joined it
  - **WHEN** Leo's after photo for it is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and no after photo is attached
- **Database refuses editing a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" was cancelled
  - **WHEN** a new name for it is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and the name is unchanged
- **Database refuses deleting a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" was cancelled
  - **WHEN** a delete of it is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and the challenge, its participants and check-ins remain
- **Grid and ranking stay after cancelling** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Nhật checked in to "Core 30 ngày" on days 1 and 2, and Phi Le cancels it on day 3
  - **WHEN** Nhật opens the challenge
  - **THEN** the grid has 30 cells, cells 1 and 2 read `đã check-in`, cell 3 and cells 4 to 30 read `không check-in` (Q-C1), and the ranking still lists the 4 participants with their days
- **Total challenge keeps its logged values** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Becky logged 110 and 75 in a running total challenge
  - **WHEN** Phi Le cancels it and Becky opens it
  - **THEN** the ranking shows Becky's total of 185
- **Ranking stops at the cancel day** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Nhật checked in to "Core 30 ngày" on days 1 and 2 and it was cancelled on day 3
  - **WHEN** Nhật opens the ranking 10 days later
  - **THEN** Nhật's share reads 67% (2 of 3 days)
- **Check-in before the cancel is kept** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Nhật checked in to "Core 30 ngày" today
  - **WHEN** Phi Le cancels it later the same day
  - **THEN** today's cell of Nhật reads `đã check-in`
- **Cancelled challenge past its end day gives the cancelled text** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" was cancelled and its original end day has passed
  - **WHEN** a new name for it is sent to the database
  - **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.`, not `Challenge đã kết thúc nên không sửa được nữa.`
- **No penalty after the original end day** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" was cancelled on day 3 and its original end day was yesterday, and Nhật has 2 of 23 days
  - **WHEN** Nhật's result is read
  - **THEN** Nhật is not marked as penalised and the page shows `Đã hủy` and no `Chưa đạt. Hình phạt: …`
- **Cancelled challenge penalises nobody** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** a participant had 5 of 23 needed days when the commit challenge was cancelled
  - **WHEN** the original end day has passed
  - **THEN** the participant is not marked as penalised
- **Below minimum at the end** (specs/challenges/spec.md) · already holds
  - **GIVEN** a participant finished with 20 of 30 days and a minimum of 23
  - **WHEN** the challenge has ended
  - **THEN** the participant is marked as penalised
- **Older app check-in on a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Nhật uses an iPhone build made before this change and "Core 30 ngày" was cancelled
  - **WHEN** Nhật taps `Check-in hôm nay`
  - **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and no check-in is recorded
- **Older app leave on a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Đông uses an iPhone build made before this change and "Chăm chỉ 30 ngày" was cancelled
  - **WHEN** Đông taps `Rời challenge`
  - **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and Đông is still a participant
- **Older app after photo on a cancelled challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Leo uses an iPhone build made before this change and a commit challenge in its last three days was cancelled
  - **WHEN** Leo sends an after photo
  - **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and no after photo is attached

Notes:
- "Below minimum at the end" is an unchanged scenario inside the MODIFIED requirement `Result and penalty`; the old `commit_progress` already passes it for a challenge that is not cancelled, so its test is green at once.
- Older-app scenarios (database half): the raised message contains `not running` (the old mapper's key), and the old `commit_progress(id, user)` returns **zero rows** for the cancelled challenge while `challenge_commit_progress(id, user)` returns one row with `penalised = false` and `days_left = 0`. The old mapper's text is checked in FB-2 `labels.test.ts`.
- "Cancelled challenge penalises nobody": a commit challenge whose minimum could no longer be reached; after the cancel, `challenge_commit_progress(...).penalised` is false for every participant, also after `setToday` past the original end day.
- "Grid and ranking stay after cancelling": days 1 and 2 checked in by Nhật (a member), cancelled on day 3: `challenge_days` has all the challenge's days, days 1 and 2 `done`, every other day `missed` (no `today_open`, `today_done`, `upcoming`), and `challenge_ranking` still lists every participant.
- "Ranking stops at the cancel day": 2 check-ins, cancel on day 3, `setToday` 10 days later: the share is 2/3 (read the `pct` column of `challenge_ranking`).

Database half of a scenario owned by FB-6 (extra test, not counted here):
- **Member who had not joined cannot join a cancelled challenge (database)**: Becky's `join_challenge` on a cancelled challenge is refused with `was cancelled` and she is not a member.
## Contract (copied from design.md, only what this FB needs)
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
## Files
Create: `supabase/tests/edit-challenge-cancelled.test.ts` · Edit: nothing · Touch nothing else. The migration is merged; do not edit it; report a suspected migration bug to the TL with the test name and the message.
## Pattern to follow
`supabase/tests/challenge-checkin-grid.test.ts` (grid and ranking reads) and `supabase/tests/vice-lead.test.ts` (helpers).
## Test setup
- Imports and helpers as in `supabase/tests/vice-lead.test.ts`: `import { afterEach, beforeEach, describe, expect, it } from 'vitest'; import { TestDb, rejects } from './harness'; import { Group, setupGroup } from './fixtures';`. `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`.
- Copy `challenge(type, start, end, extra)` and `beforePhoto(u)` from `vice-lead.test.ts` (they call `create_challenge` as the leader and `add_photo`). Days are strings; build them with a small `day(n)` helper from `TODAY = '2026-11-26'` (`new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)`).
- `g.member('Leo')` adds a member; `g.db.as(userId, sql, params)` runs as that user; `g.db.admin(sql, params)` reads any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day (use it between opening a form, i.e. reading `version`, and saving).
- Appoint Đông as vice lead: `await g.db.as(g.leader, 'select public.set_vice_lead($1, true)', [dong])`.
- Join: `select public.join_challenge($1, $2)` with the challenge id and a before-photo id (null for non-commit); check-in: `select public.log_challenge($1, 1)`; leave: `select public.leave_challenge($1)`; after photo: `select public.set_after_photo($1, $2)`.
- New functions: `select public.update_challenge($1, $2, $3::jsonb)` (id, version, patch), `select public.delete_challenge($1)`, `select public.cancel_challenge($1)`. Read the version with `select version from public.challenges where id = $1` via `g.db.admin`.
- Run time: each test builds a fresh PGlite (slow under load). A timeout is not a verdict: rerun the file alone.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-9 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `supabase/tests/edit-challenge-cancelled.test.ts`: header `// spec: challenges (Cancelled challenge is frozen, Cancelled challenge keeps its data, Ranking stops at the cancel day, Cancelling while others act, Cancelled is checked first, Cancelled challenge after its end day, Result and penalty, Older app and a cancelled challenge) — change edit-challenge`, the 16 owned tests and the 1 `(database)` test. Tests should pass at once (code exists since FB-1). Commit: `test(FB-9): cancelled challenge`
2. No feat commit. A test bug: fix in a `test(FB-9): fix …` commit.
## Commands
Test: `npm test -w @calis/db -- tests/edit-challenge-cancelled.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The file has the 16 owned tests and the `(database)` test, titled exactly; all pass.
- [ ] Each refusal asserts `was cancelled` and then that nothing changed (no entry, still a member, no after photo, name unchanged, challenge still there).
- [ ] The three older-app tests assert `not running` is contained in the message and that old `commit_progress` returns no row.
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the created test file; `npm run typecheck` is green.
## Rules that apply
- A cancelled challenge accepts no join, check-in, logged value, leave, after photo, edit, delete or second cancel (D6); `end_day` is never rewritten (D1).
- Shares stop at `least(today, end_day, cancelled_on)` (D9).
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
