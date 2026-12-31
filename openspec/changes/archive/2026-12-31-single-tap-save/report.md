# Report: single-tap-save
Date: 2026-12-31 · Branch: change/single-tap-save (cut from main 6ae2d18) · Result: ⚠️ work left: merge into `main` and push (web deploy) approved, not done yet
Models: Team Lead Opus 5.6 · PO none (fast lane, the stakeholder's sentence is the BR) · SA none · TL Sonnet 5.5 medium · devs Haiku 5.5 low · QEs Haiku 5.5 low · overrides: none known (models from the agent definitions)

## What users see change
- Every button, form or picker that writes sends one request per tap. A quick second tap (a double tap) no longer posts a second comment, check-in, challenge, lesson copy, assignment, session, invite code or schedule save.
- A different choice is still sent: ticking another exercise, reacting to another post, poking another member, `Tham gia` then `Không`, and going back to an earlier choice (tick, untick, tick again).
- After a success or a failure the next tap works.
- Nothing changes in wording, layout or the database.

## BR: scenarios
30 scenarios under `app-shell` (requirement "A button that writes sends one request per tap"), each with a test of its exact name: 6 hook scenarios in `apps/web/src/shared/useOnceMutation.test.tsx`; the screen scenarios in `group-single-tap`, `challenge-single-tap`, `assign-single-tap`, `calendar-single-tap`, `sessions-single-tap`, `profile-single-tap`, `onboarding-single-tap` and `members-single-tap` test files. All passed.
Approval: the stakeholder, 2026-12-31: "có, sửa hết các nút đó rồi deploy lên web". Spec review: none (fast lane).

## EA (TL, `design.md`): key decisions
- One hook, `useOnceMutation`, replaces `useMutation` at every write site. Release is after the settled state is committed, not in `onSettled` and not in a `mutate`-level callback (checked in the TanStack 5.108.4 source): options-level `onSettled` runs before the settled state reaches React, and per-call callbacks are dropped for replaced or unmounted mutations.
- The lock has a slot (`key`, what the request is about) and a choice (`value`): only an immediate repeat of the last accepted choice of a slot is dropped. A, B, A sends all three (a first design that keyed by value lost the third call; the Team Lead caught it before any dev started).
- The old per-site flags (`posting`, `leaveOnce`, `removing`, `stopping`) were removed: a call the hook drops never fires the per-call callback that cleared them.
- Invariants I1 to I3 have seeded property tests (40 seeds per invariant after QE, down from 200: the mutant without the drop line still fails the same 6 tests).

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model (dev · QE) |
|---|---|---|---|---|---|
| FB-1 hook and tests | dev-1 | qe-1 | 0 (one request from the Team Lead: faster seeds) | 25a204d | Haiku 5.5 low · Haiku 5.5 low |
| FB-2 community comments, reactions, photos | dev-1 | qe-2 | 0 | eb0182a | same |
| FB-3 community challenges | dev-2 | qe-1 | 0 | a025c65 | same |
| FB-4 Giao bài and library | dev-3 | qe-1 | 0 | a0fd80b | same |
| FB-5 calendar, workout card, sessions | dev-1 | qe-2 | 0 | 25a6e0c | same |
| FB-6 profile, members, onboarding, sign-out | dev-2 | qe-2 | 0 | decabb1 | same |
| FB-7 the check script | dev-3 | qe-1 | 0 | a68c35a | same |
55 sites in 16 files (design.md D5 lists each with its lock; the plan said 54 until `useSignOut.ts` was counted).

## Testing (QE)
- `npm run check` on d2c0499, 2026-12-31 20:51 to 20:54, quiet machine, exit 0: knowledge 45 files 0 problems; check:mutations ok; OpenSpec 16/16; web 448/448 in 52 files; domain 22/22; database 289/289 in 23 files; type check green.
- Playwright 69/69 with 3 workers in 1.3 min, visual comparison in its usual band (log `~/claude-app-team/run-files/calis-app/2026-12-31/e2e4.log`).
- Red runs shown for every double-tap test (two calls on the old code). In a real browser (trial mode, double click): comment, photo, reaction (on, then off on a later tap), `Ghi`, `Check-in hôm nay`, `Xác nhận rời`, `Nhân bản` (5 to 6, then a later click to 7), `Lưu giáo án`, `Giao bài`, `Thêm buổi`, park `Check-in`, tick/untick/tick stays ticked, `Tham gia` then `Không` keeps `Không`, `Tạo mã mới` one code, training days saved, streak goal A, B, A keeps A.
- Not checked in a browser: `Hoàn thành buổi tự tập` (never appears in the trial data), `Vào nhóm` and `Lên bậc` (unit tests only), sign-out (hidden in trial mode, no double-tap test; signing out twice is harmless), a real phone.

## Review and merge (TL)
- Reviewed each diff against the card: only the card's files, test commit before feat commit, no `.skip`/`.only`/TODO, the old flags removed.
- Escaped defect: a double tap on write buttons sent two requests (found by the breaker on `Đăng ảnh`, 2026-12-31, then listed for the other buttons) → should have been caught by a script or test that finds `useMutation` used with only an `isPending` lock; none existed → check added: `scripts/check_mutation_guard.mjs` (joined to `npm run check`; 16 offending files on the old code, none now) plus the double-tap tests.

## Open items and risks
- The lock is per screen instance: two devices or two tabs are not covered (the database still refuses some second calls, such as a second check-in the same day).
- The iPhone app gets the fix in the first build after 0.5.2 (4); none is planned.
- Manual checks by design: a real fast double tap on a phone is a nice-to-have; not done, not required.

## Decisions for you
- Merge change/single-tap-save into main and push (web deploy): approved by your words "có, sửa hết các nút đó rồi deploy lên web" after a green suite (now green); not done yet. No migration.
