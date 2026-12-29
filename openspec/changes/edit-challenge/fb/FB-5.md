# FB-5 · Database property tests: invariants I1–I7
Dev: dev-1 · QE: qe-1 · Wave: 2 · Lane: [db] · Tasks: 5.1–5.4 · Depends on: FB-1
## Goal
Write the seven property tests that drive the real database functions through random sequences of events, one test per invariant.
## Scenarios (test names, exact)
This card owns no scenario; it owns the seven invariants of design.md. Every test title is `I<n>: <the sentence>` (the sentence copied from the table below).
## Invariants
- I1: A participant of a commit challenge always has a before photo. · events: join, type change, double tap
- I2: Once a challenge has started, its type, dates, minimum rate, penalty, targets, lesson and exercise never change. · events: edit (stale or fresh), midnight, cancel
- I3: A cancelled challenge never changes again: its row, members and entries stay as they were at the cancel. · events: check-in, join, leave, edit, delete, second cancel, midnight
- I4: Nobody in a cancelled challenge is penalised, and its ranking and progress stay the same as days pass. · events: midnight after the cancel, past the end day
- I5: Every entry lies between the start day and the end day, and never after the cancel day. · events: edit of dates, check-in, cancel, midnight
- I6: The version grows by one with each saved edit and never otherwise, and a save sent with an older version that would change something is never stored. · events: edit by two editors, join, check-in, cancel, double tap
- I7: A deleted challenge leaves no members and no entries, and its before photos remain. · events: join with a photo, delete, double tap
## Contract (copied from design.md, only what this FB needs)
### Invariants

`I<n>` property tests live in `edit-challenge-invariants.test.ts` (FB-5), one `it('I<n>: <sentence>')` each, sharing one generator.
- **Generator:** a seeded loop in Vitest with `mulberry32(20261229)`. Each test runs 25 sequences of 12 events on one `setupGroup()` database, with a fresh challenge per sequence (random type, start in 0–3 days, 3–8 days long; Đông appointed vice lead).
- **Events:** advance the day (0–2 days) · join by Leo or Becky (with or without a before photo) · leave · check-in or logged value · edit by Phi Le or Đông with a random patch and either the current or a stale version · a double tap (the previous event again) · delete · cancel.
- Refusals are expected and caught. After every event the invariants are checked with `g.db.admin`. On failure the test throws the seed, the sequence index and the event list as JSON.
- Per-test timeout: 120 s (the machine is often loaded).

| I | Rule | Events that interleave |
|---|---|---|
| I1 | A participant of a commit challenge always has a before photo. | join, type change, double tap |
| I2 | Once a challenge has started, its type, dates, minimum rate, penalty, targets, lesson and exercise never change. | edit (stale or fresh), midnight, cancel |
| I3 | A cancelled challenge never changes again: its row, members and entries stay as they were at the cancel. | check-in, join, leave, edit, delete, second cancel, midnight |
| I4 | Nobody in a cancelled challenge is penalised, and its ranking and progress stay the same as days pass. | midnight after the cancel, past the end day |
| I5 | Every entry lies between the start day and the end day, and never after the cancel day. | edit of dates, check-in, cancel, midnight |
| I6 | The version grows by one with each saved edit and never otherwise, and a save sent with an older version that would change something is never stored. | edit by two editors, join, check-in, cancel, double tap |
| I7 | A deleted challenge leaves no members and no entries, and its before photos remain. | join with a photo, delete, double tap |

Truly simultaneous transactions behind I1, I3 and I6 are M1.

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
Create: `supabase/tests/edit-challenge-invariants.test.ts` · Edit: nothing · Touch nothing else. A violated invariant is a finding for the TL (the JSON in the thrown error is the evidence), not something you fix in the migration.
## Pattern to follow
`supabase/tests/vice-lead.test.ts` (helpers, `setupGroup`) and the generator described in the Contract. No property-test library exists: write `mulberry32(seed)` (a ~6-line seeded PRNG) in the file.
## Test setup
- Imports and helpers as in `supabase/tests/vice-lead.test.ts`: `import { afterEach, beforeEach, describe, expect, it } from 'vitest'; import { TestDb, rejects } from './harness'; import { Group, setupGroup } from './fixtures';`. `beforeEach(async () => { g = await setupGroup(TODAY); })`, `afterEach(() => g.db.close())`.
- Copy `challenge(type, start, end, extra)` and `beforePhoto(u)` from `vice-lead.test.ts` (they call `create_challenge` as the leader and `add_photo`). Days are strings; build them with a small `day(n)` helper from `TODAY = '2026-11-26'` (`new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)`).
- `g.member('Leo')` adds a member; `g.db.as(userId, sql, params)` runs as that user; `g.db.admin(sql, params)` reads any table; `g.db.setToday('YYYY-MM-DD')` moves the Vietnam day (use it between opening a form, i.e. reading `version`, and saving).
- Appoint Đông as vice lead: `await g.db.as(g.leader, 'select public.set_vice_lead($1, true)', [dong])`.
- Join: `select public.join_challenge($1, $2)` with the challenge id and a before-photo id (null for non-commit); check-in: `select public.log_challenge($1, 1)`; leave: `select public.leave_challenge($1)`; after photo: `select public.set_after_photo($1, $2)`.
- New functions: `select public.update_challenge($1, $2, $3::jsonb)` (id, version, patch), `select public.delete_challenge($1)`, `select public.cancel_challenge($1)`. Read the version with `select version from public.challenges where id = $1` via `g.db.admin`.
- Run time: each test builds a fresh PGlite (slow under load). A timeout is not a verdict: rerun the file alone.
- One `setupGroup()` database per test; a fresh challenge per sequence. Per-test timeout 120 s: `it('I1: …', async () => { … }, 120_000)`.
- Events are small async functions picked by the PRNG; refusals are expected: wrap each in `try { … } catch {}` and record `{ event, refused }` in the event list. After every event run the invariant checks with `g.db.admin`. On a violation throw `new Error(JSON.stringify({ seed, sequence, events }))`.
- Make every test also prove it can fail: a final plain test `generator reaches the interesting events` that counts, over the whole run, that at least one join, one cancel, one delete, one stale edit and one midnight happened (so the generator is not vacuous).
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-5 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write the file with the shared generator, the seven `I<n>` tests and the vacuity test. Header `// spec: challenges (Editing an upcoming challenge, Editing a running challenge, Edited by someone else since the form opened, Cancelled challenge is frozen, Cancelled challenge after its end day, Deleting an upcoming challenge) — change edit-challenge`. The code already exists (FB-1): tests should pass. Commit: `test(FB-5): invariants I1-I7`
2. No feat commit. Run the file twice to see it is stable (seed fixed: `mulberry32(20261229)`).
## Commands
Test: `npm test -w @calis/db -- tests/edit-challenge-invariants.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Seven tests titled `I1: …` to `I7: …` with the sentences above, one `generator reaches the interesting events` test; all pass.
- [ ] Each invariant test calls the real SQL functions (`update_challenge`, `join_challenge`, `log_challenge`, `cancel_challenge`, `delete_challenge`, `leave_challenge`) and reads state with SQL; none re-implements a rule in TypeScript.
- [ ] The seed is `mulberry32(20261229)`, 25 sequences of 12 events, per-test timeout 120000.
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the created test file; `npm run typecheck` is green.
## Rules that apply
- Invariants: PGlite has one connection, so truly simultaneous transactions are manual check M1, not tested here.
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
