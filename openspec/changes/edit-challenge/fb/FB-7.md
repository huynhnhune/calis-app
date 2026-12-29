# FB-7 · Database tests: editing rules
Dev: dev-3 · QE: qe-1 · Wave: 2 · Lane: [db] · Tasks: 7.1–7.4 · Depends on: FB-1
## Goal
Prove with database tests every rule of `update_challenge`: who, which fields, which day, the type lock and the day turning while a form is open.
## Scenarios (test names, exact)
- **Change every field before anyone joins** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** a commit challenge "Core tháng 1" starts in 5 days and nobody has joined
  - **WHEN** Phi Le changes it to the type `Chăm chỉ (số ngày)` with the target 20, new start and end days and a new description, and taps `Lưu thay đổi`
  - **THEN** the challenge is saved as a consistency challenge with the target 20, those days and that description, and no minimum rate
- **Change days with participants keeps them joined** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "… – Không bỏ buổi" starts in 7 days and 7 members have joined
  - **WHEN** Phi Le moves its start one day later and taps `Lưu thay đổi`
  - **THEN** the new start day is saved and the challenge still has 7 participants
- **Database refuses a new type with participants** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Không bỏ buổi" starts in 7 days and Leo has joined
  - **WHEN** a new type `total` for it is sent to the database
  - **THEN** the request is refused with `Đã có người tham gia nên không đổi được loại challenge.` and the type is unchanged
- **Database refuses a wrong consistency target on edit** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Không bỏ buổi" is a consistency challenge that starts in 7 days
  - **WHEN** a target of 0 for it is sent to the database
  - **THEN** the request is refused with `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.` and the target is unchanged
- **Name-only save on a running progress challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Treo xà lâu hơn" is a running progress challenge with the exercise Dead hang
  - **WHEN** Phi Le changes only its name and taps `Lưu thay đổi`
  - **THEN** the new name is saved and the exercise and dates are unchanged
- **Unchanged locked field sent with its saved value** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** a new name and its saved end day are sent to the database
  - **THEN** the new name is saved
- **Database refuses a blank name** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** a name of only spaces is sent to the database
  - **THEN** the request is refused with `Challenge cần có tên.` and the name is unchanged
- **Database refuses a start day in the past** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Không bỏ buổi" starts in 7 days
  - **WHEN** a start day of yesterday for it is sent to the database
  - **THEN** the request is refused with `Ngày bắt đầu không được trước hôm nay.` and the start day is unchanged
- **Rename a running challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** Phi Le changes its name to "Core 30 ngày tháng 12", its description and its reward, and taps `Lưu thay đổi`
  - **THEN** the three values are saved and the participants, check-ins and days are unchanged
- **Database refuses a new end day on a running challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** a later end day for it is sent to the database
  - **THEN** the request is refused with `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` and the end day is unchanged
- **Database refuses a new penalty on a running challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** a new penalty or minimum rate for it is sent to the database
  - **THEN** the request is refused with `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` and the penalty and minimum rate are unchanged
- **Database refuses renaming an ended challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Squat 3.000" has ended
  - **WHEN** a new name for it is sent to the database
  - **THEN** the request is refused with `Challenge đã kết thúc nên không sửa được nữa.` and the name is unchanged
- **Challenge starts while the form is open** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le opened `Sửa challenge` on "… – Không bỏ buổi" the day before its start day and the Vietnam day turns to the start day
  - **WHEN** he saves a new end day
  - **THEN** `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` is shown, the form keeps his input and the end day is unchanged
- **Name-only save after the start is kept** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le opened `Sửa challenge` on "… – Không bỏ buổi" the day before its start day and the Vietnam day turns to the start day
  - **WHEN** he changes only the name and saves
  - **THEN** the new name is saved
- **Challenge ends while the form is open** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le opened `Sửa challenge` on a running challenge on its end day and the Vietnam day turns to the next day
  - **WHEN** he saves a new name
  - **THEN** `Challenge đã kết thúc nên không sửa được nữa.` is shown, the form keeps his input and the name is unchanged
- **Someone joins while the type is being changed** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has `Sửa challenge` open on a challenge nobody had joined, starting in 5 days, and Leo joins it
  - **WHEN** Phi Le saves a new type
  - **THEN** `Đã có người tham gia nên không đổi được loại challenge.` is shown and the type is unchanged

Database halves of scenarios owned by other cards (extra tests, titled with the scenario name plus ` (database)`, not counted as owned here):
- **Vice lead edits a challenge (database)** (owner FB-10): Đông, appointed vice lead, saves a new name for an upcoming challenge; the stored name is the new one.
- **Type unlocks when the only participant left (database)** (owner FB-4): a consistency challenge starts in 5 days, Leo joins then leaves (`leave_challenge`); `update_challenge` with a new type `total` now succeeds and the stored type is `total`.
- **Moving the start to today starts the challenge (database)** (owner FB-11): an upcoming challenge with Leo joined; `update_challenge` with `start_day` = today succeeds; then Leo's `log_challenge(id, 1)` succeeds.
- Three rules of `update_challenge` that no scenario names, added by the Team Lead after QE (extra tests, not owned scenarios):
  - **Database refuses an end day before the start day (database)**: `{"end_day": <before the start>}` on an upcoming challenge is refused with `the end day cannot be before the start day`; the row is unchanged.
  - **Database refuses a minimum rate outside 0 to 1 (database)**: `{"min_rate": 1.5}` and `{"min_rate": 0}` on an upcoming commit challenge are refused with `the minimum rate must be above 0 and at most 1`; the row is unchanged.
  - **Database refuses an unknown field (database)**: `{"colour": "red"}` is refused with `unknown challenge field colour`; the row and its version are unchanged.
## Contract (copied from design.md, only what this FB needs)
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
Create: `supabase/tests/edit-challenge-edit.test.ts` · Edit: nothing · Touch nothing else. The migration is merged; do not edit it. A failing test that you believe is a migration bug: stop and report it to the TL with the test name and the message (the TL cuts a fix card).
## Pattern to follow
`supabase/tests/vice-lead.test.ts` (helpers) and `supabase/tests/challenge-checkin-grid.test.ts` (running challenge arrangement with `setToday`).
## Test setup
- Imports and helpers as in `supabase/tests/vice-lead.test.ts`: `import { afterEach, beforeEach, describe, expect, it } from 'vitest'; import { TestDb, rejects } from './harness'; import { Group, setupGroup } from './fixtures';`. `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`.
- Copy `challenge(type, start, end, extra)` and `beforePhoto(u)` from `vice-lead.test.ts` (they call `create_challenge` as the leader and `add_photo`). Days are strings; build them with a small `day(n)` helper from `TODAY = '2026-11-26'` (`new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)`).
- `g.member('Leo')` adds a member; `g.db.as(userId, sql, params)` runs as that user; `g.db.admin(sql, params)` reads any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day (use it between opening a form, i.e. reading `version`, and saving).
- Appoint Đông as vice lead: `await g.db.as(g.leader, 'select public.set_vice_lead($1, true)', [dong])`.
- Join: `select public.join_challenge($1, $2)` with the challenge id and a before-photo id (null for non-commit); check-in: `select public.log_challenge($1, 1)`; leave: `select public.leave_challenge($1)`; after photo: `select public.set_after_photo($1, $2)`.
- New functions: `select public.update_challenge($1, $2, $3::jsonb)` (id, version, patch), `select public.delete_challenge($1)`, `select public.cancel_challenge($1)`. Read the version with `select version from public.challenges where id = $1` via `g.db.admin`.
- Run time: each test builds a fresh PGlite (slow under load). A timeout is not a verdict: rerun the file alone.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-7 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `supabase/tests/edit-challenge-edit.test.ts`: header `// spec: challenges (Editing an upcoming challenge, Only changed fields count, New start day not in the past, Editing a running challenge, Ended challenge is locked, Saving after the challenge changed) — change edit-challenge`, the 16 owned tests and the 6 `(database)` tests. The code already exists (FB-1), so the tests should pass at once: that is expected for this card. Run the file. Commit: `test(FB-7): editing rules`
2. There is no feat commit. If a test fails for a reason in the test, fix the test in a `test(FB-7): fix …` commit; if the migration is wrong, report it.
## Commands
Test: `npm test -w @calis/db -- tests/edit-challenge-edit.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The file has the 16 owned tests and the 6 `(database)` tests, titled exactly; all pass.
- [ ] Each refusal test asserts the raw message from the table and then reads the row with `g.db.admin` to show the field is unchanged (spec: "… is unchanged").
- [ ] "Name-only save on a running progress challenge" sends `{ name: 'x' }` only and also checks the stored `exercise_id` is untouched and `version` rose by 1.
- [ ] "Unchanged locked field sent with its saved value" sends the saved value of a locked field plus a new name after the start and succeeds.
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the created test file; `npm run typecheck` is green.
## Rules that apply
- Only changed fields count (D3); step 6 (no change → no-op) runs before step 7 (version) (D2).
- Day turns are simulated with `setToday` between reading the version and saving.
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
