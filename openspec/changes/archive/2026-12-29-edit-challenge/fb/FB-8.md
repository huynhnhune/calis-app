# FB-8 · Database tests: versions, delete and notifications
Dev: dev-1 · QE: qe-1 · Wave: 2 · Lane: [db] · Tasks: 8.1–8.4 · Depends on: FB-1
## Goal
Prove with database tests the version check between two editors, delete, and that edits, deletes and cancels notify nobody.
## Scenarios (test names, exact)
- **Second save of a different field is refused** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le and Đông, the vice lead, both opened `Sửa challenge` on "… – Không bỏ buổi"
  - **WHEN** Đông saves a new reward and then Phi Le saves a new name
  - **THEN** Phi Le sees `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`, the challenge has Đông's reward and its old name
- **Reopening the form shows the new version and saves** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le's save of "… – Không bỏ buổi" was refused because Đông had saved a new reward
  - **WHEN** Phi Le closes the form, taps `Sửa challenge` again, changes the name and saves
  - **THEN** the form showed Đông's reward, and the challenge has Phi Le's name and Đông's reward
- **Member activity does not block a save** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has `Sửa challenge` open on the running "Chăm chỉ 30 ngày"
  - **WHEN** Leo joins it, Nhật checks in, Đông leaves it, and then Phi Le saves a new name
  - **THEN** the new name is saved
- **Same editor saves again after their own save** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le saved a new name for "… – Không bỏ buổi"
  - **WHEN** he taps `Sửa challenge` again, changes the reward and saves
  - **THEN** the reward is saved
- **Retry after a failed request saves** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le's save of a new name for "… – Không bỏ buổi" failed because the connection dropped and nobody else edited it
  - **WHEN** he taps `Lưu thay đổi` again
  - **THEN** the new name is saved
- **Cancelled check comes before the edited check** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has `Sửa challenge` open on "Core 30 ngày", Đông saves a new name and then cancels it
  - **WHEN** Phi Le saves
  - **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown
- **Delete after another editor's save goes ahead** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has "… – Không bỏ buổi" open and Đông, the vice lead, saves a new name for it
  - **WHEN** Phi Le taps `Xóa challenge` and `Xác nhận xóa`
  - **THEN** the challenge is deleted
- **Cancel after another editor's save goes ahead** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has "Core 30 ngày" open and Đông, the vice lead, saves a new reward for it
  - **WHEN** Phi Le taps `Hủy challenge` and `Xác nhận hủy`
  - **THEN** the challenge is cancelled
- **Database refuses deleting a running challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** a delete of it is sent to the database
  - **THEN** the request is refused with `Chỉ xóa được challenge chưa bắt đầu.` and the challenge, its participants and check-ins remain
- **Deleting a commit challenge keeps before photos private** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** a commit challenge starts in 3 days and Leo joined it with a before photo
  - **WHEN** Phi Le deletes the challenge
  - **THEN** Leo's before photo is not deleted (Q2); Leo, the leader and the vice lead can still read it through the database; no other member can; and no screen shows it (album, feed, challenge page)
- **Challenge deleted while the form is open** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le has `Sửa challenge` open on "… – Không bỏ buổi" and Đông, the vice lead, deletes it
  - **WHEN** Phi Le saves
  - **THEN** `Challenge này không còn nữa.` is shown and no challenge is created or changed
- **Second delete of the same challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Phi Le and Đông both see the delete confirmation of "… – Không bỏ buổi" and Đông confirms first
  - **WHEN** Phi Le taps `Xác nhận xóa`
  - **THEN** `Challenge này không còn nữa.` is shown
- **Editing and deleting notify nobody** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Leo has joined "… – Không bỏ buổi" and has notifications on
  - **WHEN** Phi Le changes its start day and later deletes it
  - **THEN** no notification is created for Leo or anyone else
- **Cancelling notifies nobody** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Leo has joined the running "Core 30 ngày" and has notifications on
  - **WHEN** Phi Le cancels it
  - **THEN** no notification and no feed event is created
- **Member joins a deleted challenge** (specs/challenges/spec.md) · new (tests only: the code is FB-1)
  - **GIVEN** Leo has the upcoming seeded challenge "… – Không bỏ buổi" open and Phi Le deletes it
  - **WHEN** Leo taps `Tham gia challenge`
  - **THEN** `Challenge này không còn nữa.` is shown and Leo is not a participant of any challenge by that name

Database half of a scenario owned by FB-4 (extra test, not counted as owned here):
- **Second save of the same field is refused (database)**: Phi Le and Đông both read version v; Đông's `update_challenge(id, v, {"name": "Không bỏ buổi B"})` succeeds; Phi Le's save with version v of the same `name` field (a different value) is refused with `changed by someone else` and the stored name is Đông's.

Extra test (title exact, not an owned scenario): **Leader of another group cannot reach the challenge (database)**: create a second group with its own leader (`const other = await g.db.account('other@example.com')` then `g.db.admin("select public.bootstrap_group('Other', $1, 'Other Leader')", [other])`); as `other`, `update_challenge`, `delete_challenge` and `cancel_challenge` on the first group's challenge are each refused with `challenge not found`, and the challenge is unchanged (name, version, `cancelled_on` null, row exists). This covers `lock_challenge`'s `group_id = my_group()` filter. The test count of this card is therefore 15 owned + 2 `(database)`/extra tests.

Hints: "Retry after a failed request saves" sends the same save twice with the old version: the second returns the current version and writes nothing (version rose by 1 only once). "Deleting a commit challenge keeps before photos private": Leo joins a commit challenge with a photo from `beforePhoto(leo)`; the leader deletes the challenge; then `select * from public.photos where id = $1` as Leo, as the leader and as Đông returns the row, as Becky returns no row, and `select * from public.album()` as Becky does not list it. "Editing and deleting notify nobody" and "Cancelling notifies nobody": count rows of `notification_queue` and `feed_events` before and after (Leo has a push subscription via `public.subscribe_push` as in `vice-lead.test.ts`).
## Contract (copied from design.md, only what this FB needs)
### D2. One version number, bumped only by edits
The new column `version int not null default 0` is bumped by `update_challenge` and nothing else. The form sends the version it opened with. Under the row lock, a different stored version refuses the save with `this challenge was changed by someone else` (Q3 (b)). Joins, leaves, check-ins, cancel and delete do not touch it, so member activity never blocks a save. Delete and cancel ignore it.
- **Lost response on retry.** If a stale save would change nothing (every field it sends already holds that value), it succeeds as a no-op. So a retry after a lost response does not trip the check ("Retry after a failed request saves").
- **Rejected: `updated_at` timestamps.** Clock precision and the PGlite/Postgres differences make equality fragile; an integer is exact.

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
Create: `supabase/tests/edit-challenge-versions.test.ts` · Edit: nothing · Touch nothing else. The migration is merged; do not edit it; report a suspected migration bug to the TL with the test name and the message.
## Pattern to follow
`supabase/tests/vice-lead.test.ts` (helpers and the `subscribe` / `queued` helpers) and `supabase/tests/challenges-notifications.test.ts` (counting notifications).
## Test setup
- Imports and helpers as in `supabase/tests/vice-lead.test.ts`: `import { afterEach, beforeEach, describe, expect, it } from 'vitest'; import { TestDb, rejects } from './harness'; import { Group, setupGroup } from './fixtures';`. `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`.
- Copy `challenge(type, start, end, extra)` and `beforePhoto(u)` from `vice-lead.test.ts` (they call `create_challenge` as the leader and `add_photo`). Days are strings; build them with a small `day(n)` helper from `TODAY = '2026-11-26'` (`new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)`).
- `g.member('Leo')` adds a member; `g.db.as(userId, sql, params)` runs as that user; `g.db.admin(sql, params)` reads any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day (use it between opening a form, i.e. reading `version`, and saving).
- Appoint Đông as vice lead: `await g.db.as(g.leader, 'select public.set_vice_lead($1, true)', [dong])`.
- Join: `select public.join_challenge($1, $2)` with the challenge id and a before-photo id (null for non-commit); check-in: `select public.log_challenge($1, 1)`; leave: `select public.leave_challenge($1)`; after photo: `select public.set_after_photo($1, $2)`.
- New functions: `select public.update_challenge($1, $2, $3::jsonb)` (id, version, patch), `select public.delete_challenge($1)`, `select public.cancel_challenge($1)`. Read the version with `select version from public.challenges where id = $1` via `g.db.admin`.
- Run time: each test builds a fresh PGlite (slow under load). A timeout is not a verdict: rerun the file alone.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-8 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `supabase/tests/edit-challenge-versions.test.ts`: header `// spec: challenges (Edited by someone else since the form opened, Delete and cancel do not check for edits, Deleting an upcoming challenge, Saving after the challenge changed, No notification for challenge edits) — change edit-challenge`, the 15 owned tests and the 1 `(database)` test. Tests should pass at once (code exists since FB-1). Commit: `test(FB-8): versions, delete and notifications`
2. No feat commit. A test bug: fix in a `test(FB-8): fix …` commit.
## Commands
Test: `npm test -w @calis/db -- tests/edit-challenge-versions.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The file has the 15 owned tests, the `(database)` test and `Leader of another group cannot reach the challenge (database)`, titled exactly; all pass.
- [ ] Version assertions read `version` from `public.challenges` with `g.db.admin` (rose by exactly 1 per saved edit; unchanged after join, check-in, cancel, a no-op retry).
- [ ] The photo test asserts the four reads (Leo, leader, Đông see the row; Becky does not).
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the created test file; `npm run typecheck` is green.
## Rules that apply
- The version is bumped only by edits (D2); delete and cancel ignore it.
- The kept before photo is private to its owner, the leader and the vice lead (Q2 (a)).
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
