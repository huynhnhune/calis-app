# Report: edit-challenge
Date: 2026-12-29 · Branch: change/edit-challenge · Result: ✅ done on the branch; ⚠️ work left for the stakeholder: not merged into `main`, not pushed, migrations not applied to calis-prod
Models: Team Lead Opus 5.6 · PO Opus 5.5 medium · SA Opus 5.5 medium · TL Sonnet 5.5 medium · devs Haiku 5.5 low · QEs Haiku 5.5 low · overrides: none (from the status file: every `[auto]` line shows the definition's model)

## What users see change
- The leader and the vice lead get `Sửa challenge` on an upcoming or running challenge page. Upcoming: every field of the create form (the type locks once someone has joined, the start day cannot be in the past). Running: only name, description and reward.
- `Xóa challenge` on an upcoming challenge (confirm, participants lose their registration, before photos are kept and shown nowhere).
- `Hủy challenge` on a running challenge (confirm, cannot be undone, data kept, nobody penalised). A cancelled challenge sits in `Đã kết thúc (n)` with the pill `Đã hủy`, its grid shows `không check-in` after the cancel day, shares stop at the cancel day, and no join, check-in, leave, after photo, edit or delete is possible.
- Two editors: the later save is refused with `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`; the form keeps the input. Nobody is notified of an edit, delete or cancel.
- Older installed iPhone builds: a cancelled commit challenge hides its progress block; a cancelled consistency challenge still shows `Check-in hôm nay`, which the database refuses with `Challenge chưa bắt đầu hoặc đã kết thúc.` (accepted, manual check M2).

## BR (PO): scenarios
92 scenarios, each with a test of the exact name (checked by script across all FB branches on 2026-12-29). Files: `supabase/tests/edit-challenge-core.test.ts` (7), `-edit.test.ts` (16 + 6 database halves/rules), `-versions.test.ts` (15 + 2 + 2 FB-12), `-cancelled.test.ts` (16 + 1); `apps/web/src/features/community/challenge-edit-form.test.tsx` (12), `challenge-lead-controls.test.tsx` (11), `challenge-cancelled.test.tsx` (9), `challengePatch.test.ts`, `challengeState.test.ts`, `shared/labels.test.ts`; `apps/web/e2e/challenge-edit.spec.ts` (6 + extras). qe-1 integration: 92/92 scenario titles found; every test passes (see Testing).
Spec review (SA): two parts, fixed before GATE 1; the stakeholder answered the questions and approved (`spec-review.md`; Q1–Q8, Q-C1).

## EA (SA): key decisions
- One migration `20261128002600_edit_challenge.sql` (+ `20261128002700_rejoin_before_photo.sql` from FB-12): cancel is a stored fact (`cancelled_on`, `cancelled_by`), never derived from dates; `end_day` is not rewritten.
- One `version` column bumped only by edits; the later save is refused, a stale save that changes nothing succeeds (a lost response can be retried).
- The client sends only changed fields; started challenges take only name, description, reward.
- Row locks (FOR UPDATE for edit/delete/cancel, FOR SHARE for join/leave/log/after photo), challenge first, member second.
- Older builds: `commit_progress` returns no row for a cancelled challenge; one refusal message that old and new mappers both understand.
- The edit form is its own file and freezes the challenge, mode and version it opened with (found in FB-4 QE).

## FB (TL): work split
| FB | Lane | Dev | QE | Fix rounds | Merge |
|---|---|---|---|---|---|
| FB-1 migration + core tests | db | dev-1 | qe-1 | 0 (one finding waived by the Team Lead: null date gives a raw error) | 62e90da |
| FB-2 API, labels, state | ui | dev-2 | qe-1 | 0 | 2a4e8d8 |
| FB-3 prototype | proto | dev-3 | qe-2 | 1 (participant checkboxes removed) | b430c47 |
| FB-4 edit form + patch | ui | dev-2 | qe-1/qe-2 | 1 (frozen form) | 65945ea |
| FB-5 invariants | db | dev-1 | qe-1 | merged as base, 4 gaps closed by FB-12 | 1161994 |
| FB-6 cancelled page | ui | dev-3 | qe-1 | 1 (penalty rule hidden) | cf6e73f |
| FB-7 edit-rule tests | db | dev-3 | qe-1 | 1 (3 untested rules added) | 56f26e5 |
| FB-8 version/delete tests | db | dev-1 | qe-1 | 0 | 4f1e186 |
| FB-9 cancelled tests | db | dev-2 | qe-1 | 1 (one title) | ebf7ec1 |
| FB-10 leader controls | ui | dev-2 | qe-1 | 1 (double click) | 5611ef3 |
| FB-11 mount + e2e | ui, e2e | dev-2 | qe-2 | 4 (pill position, dialog height check, exercise rows, prototype class names) | f8eab43 |
| FB-12 fix: rejoin before photo | db | dev-1 | qe-1 | 0 | 8e82576 |

## Testing (QE)
- npm run check (qe-1, d835860): exit 0. Knowledge 43 files, OpenSpec 16/16, type check green, web 348/348, domain 22/22, database 268/268.
- e2e: 64/64 with 3 workers in 3.2 min. `visual:compare`: 2/2, challenges 10.7% light and 10.5% dark (1–12% band). Screens (qe-2): 60 captures at 320, 768 and 1280 px in both themes plus the four challenge types at 360 px: no overflow, no control under 44 px, texts as specified. Breaker (qe-3): two partial passes, no crash, no data loss; the gaps (wrong values, back and forward, keyboard, switching person mid-form, rapid presses, an ended challenge) were run by the Team Lead with a script in trial mode: wrong values blocked, six rapid presses give one delete or one cancel, an unsaved edit is dropped, focus stays in the dialog and returns to its button, no controls on an ended challenge, no console error. Final `npm run check` by the Team Lead on 045b8ca: exit 0.
- Manual: M1 (concurrent pairs on calis-dev) 9/9 as designed; M3 rows and storage rule as designed, a real signed URL not tried; M2 (older client, by the Team Lead): the build 2 client (30793e1) in trial mode on migrations 002600 and 002700: 19/19; join and check-in refused cleanly; the old client still lists a cancelled challenge as running. Not covered: a real iPhone, Google sign-in, the Supabase client path

## Review and merge (TL)
- Defects caught: FB-4 refetch defeated "refuse the second save"; FB-6 `Dưới N%` penalty line on a cancelled commit challenge; FB-7 three rules without a test; FB-9 test title drift; FB-10 double click on confirm; FB-3 participants in the prototype form; design: FB-11 journey reloaded the page (re-seeds trial data).
- Escaped defects: a rejoin after leave and a type change to commit stored no before photo -> I1 should have caught it, but FB-5's generator never reached the sequence -> added: 2 regression tests, a generator that reaches leave/type-to-commit/rejoin, and mutation proofs for four rules (version, second cancel, late check-in, type lock).

## Open items and risks
- Found at integration, accepted by the Team Lead as follow-ups (no fix card): (1) at 320 px the year in the date fields is cut (create and edit form) and `10 thành viên` wraps in the group header; at 320 and 360 px the long commitment type name is cut; the create form in production has the same rows. (2) A very long name without spaces (300 characters) makes the challenge page and list scroll sideways. (3) A days challenge accepts a target larger than its number of days (400 of 31). (4) Two challenges may have the same name; (5) `Rời challenge` has no confirmation: both are older than this change and are questions for the stakeholder.
- Follow-ups proposed (not built): (1) a script that matches every `raise exception` text in new migrations against the test files (three `update_challenge` rules had no test until a mutation run); (2) a script that compares every scenario name of a change's spec with the `it(...)` titles (FB-9 drifted by one word); (3) a check for new class names that already exist in `app.css`; (4) the prototype shows `+ Tạo challenge` to a member and `+ Thêm ảnh` in the banner while the app does not: checked, both are older than this change (they are on `main`), so they are not caused here; (5) keep the images of a passing `visual:compare` run, so a later run can be compared.
- A JSON null for `start_day`, `end_day` or `type` in `update_challenge` raises a raw 23502 (accepted, not reachable from the app).
- A stale `after_photo` after leave and rejoin of a 1-2 day challenge needs a direct API call (accepted).
- Older iPhone builds keep `Check-in hôm nay` on a cancelled consistency challenge (M2).
- Migrations 002600 and 002700 are on calis-dev; calis-prod is at 002500 (not yet in production). M1 (9/9 concurrent pairs) and M3 were run on calis-dev with test data that was deleted afterwards (row counts equal to before).
- Manual checks by design: M1 done (the Team Lead, accepted); M2 done on the old web client only, a real iPhone not tried; M3 done in part (rows and storage rule, a real signed URL not tried).

- Exercise rows of the challenge page keep the dose on one line, and the header pills sit in one row (stakeholder's request and a QE finding, FB-11; rule added to `docs/ui-spec.md`).

## Decisions for you
- Merge change/edit-challenge into main? Apply 002600 and 002700 to calis-prod (`supabase db push --remote=ofhttmwfnhuoyytzirlq`, after `--dry-run`), then push `main` (Cloudflare Pages deploys the web)? Version bump or tag?
