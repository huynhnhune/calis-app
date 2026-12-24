# Report: vice-lead
Date: 2026-12-24 · Branch: change/vice-lead · Result: ⚠️ work left (the manual storage check M1 is not run; the change is not merged into `main`, not pushed, and its migrations are not applied to Supabase)

## What users see change
- A third role, `Vice lead`. The leader (Phi Le) appoints one or more in Giao bài › Thành viên › the member › `Đặt làm vice lead`, and takes the role back with `Thôi vice lead`. It applies at once, with no confirm and no database step.
- A vice lead does what the leader does: Giao bài, the library, sessions, invite codes, challenges, the group cover, member profiles, schedules and levels, and commitment-challenge photos.
- A vice lead cannot appoint or return vice lead roles, cannot hand over the leader role (still a database step), and cannot change the leader's own level or training days (`Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`).
- A vice lead may set a level's default days, even for the leader's level (stakeholder answer, 2026-12-23).
- Labels: Tôi shows `Vice lead · Nhóm …`, the Lịch shortcut to Giao bài says `Vice lead`, the Từng thành viên row shows ` · Vice lead` (on its own line, above the schedule), the trial picker shows `Đông (vice lead)`.
- Texts: a refused leader function says `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`; a non-leader giving a workout sees `Chỉ trưởng nhóm và vice lead giao bài.`; the notification settings and the challenge photo notes name the vice lead.
- A vice lead who loses the role while writing a workout is refused at save and keeps the workout on screen; the tab goes away on the next role read (return to the app, tab switch after 30 s, reload).

## BR (PO): scenarios
All 120 scenario names of the change's spec deltas appear as test titles. They sit in `supabase/tests/vice-lead.test.ts` (46 scenario names; 60 tests with extras), `membership.test.ts`, `park-sessions.test.ts`, `challenges-notifications.test.ts`, `training-calendar.test.ts`, `daily-log.test.ts`, `workouts.test.ts`, `community-profile.test.ts`, `apps/web/src/app/vice-lead.test.tsx`, `assign.test.tsx`, `members.test.tsx`, `calendar.test.tsx`, `profile.test.tsx`, `notifications.test.tsx`, `sessions.test.tsx`, `group.test.tsx`, `photos.test.tsx`, `checkin-grid.test.tsx` and `apps/web/e2e/journeys.spec.ts`. I grepped each name; 14 contain an apostrophe and are escaped in the source.

| Group of scenarios | Test file | Result |
|---|---|---|
| Role, appointing, handover, level and days guard, library, assignment, notifications, sessions, challenges, cover, skips, profile, schedules (database) | `supabase/tests/vice-lead.test.ts` | pass (qe-1: 58/58 card scenarios, 60 tests) |
| Giao bài tab, role change while open | `apps/web/src/app/vice-lead.test.tsx` | pass (4) |
| Giao bài text, draft kept, sign-out, Tôi, Lịch, notification text | `assign`, `profile`, `calendar`, `notifications` tests | pass |
| Sessions, cover, photo view, join text, check-in grid | `sessions`, `group`, `photos`, `checkin-grid` tests | pass (FB-4: 7/7 plus one extra) |
| Appoint button, marks, refusals, hidden body metrics | `members.test.tsx` | pass (FB-5: 15/15; FB-7: 16/16) |
| Trial picker marks the vice lead | `apps/web/e2e/journeys.spec.ts` | pass |

Spec review (SA): findings were fixed and the stakeholder answered the questions before approval (`spec-review.md`; Q1–Q10 and the level-defaults answer are in `knowledge/decisions/vice-lead.md`).

## EA (SA): key decisions
- A third enum value `vice_lead`, in a migration of its own (`20261128002300`), because Postgres cannot use a new enum value in the transaction that adds it. Everything else is in `20261128002400`.
- `is_leader(group)` now accepts the leader and vice leads, so all 30 call sites (26 functions, 4 policies, two of them storage policies) follow without edits. A strict `is_group_leader` guards appointing and the leader's own level and days.
- `set_vice_lead(p_user, p_on)` is one RPC for both directions. `guard_leader_target` sits inside `set_level` and `leader_set_training_days`. `hand_over_leader` is untouched.
- `member_schedule_overview` returns the role so Từng thành viên can mark vice leads.
- Client: `leads(role)` and `ROLE_LABEL` in `shared/roles.ts`; the existing message `only the leader can do this` stays in the database and is mapped to the new Vietnamese text.
- No seed change; no limit on vice leads (Q4).

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model |
|---|---|---|---|---|---|
| FB-1 `[db]` migrations and `vice-lead.test.ts` | dev-1 | qe-1 | 0 after feat (2 extra test commits before feat, 2 extra tests kept) | c5e4377 | Haiku 5.5 |
| FB-2 `[ui]` contract and shell | dev-2 | qe-2 | 1 (test setup `fakeApi(dong)`, `trialMembers` has no silent default; the card was corrected on the save-error role) | 6b32846 | Haiku 5.5 |
| FB-3 `[proto]` prototype | dev-3 | qe-2 | 0 | 6e09fb7 | Haiku 5.5 |
| FB-4 `[ui]` sessions, cover, challenges | dev-1 | qe-2 | 1 (one extra test commit: a member sees no session controls) | a3cc163 | Haiku 5.5 |
| FB-5 `[ui]` Từng thành viên | dev-2 | qe-2 | 0 | 8889417 | Haiku 5.5 |
| FB-6 `[e2e]` trial picker journey | dev-3 | qe-2 | 0 (the test passed on the merged base; qe-2 ran the red check on the older base) | 5bdbdbf | Haiku 5.5 |
| FB-7 `[ui]` Vice lead row layout (found at integration) | dev-1 | qe-2 | 2 (a 120px column cap did not bind; then the name and mark moved onto their own line) | e9d52f7 | Haiku 5.5 |

Wave 1 ran FB-1, FB-2 and FB-3; wave 2 ran FB-4, FB-5 and FB-6; FB-7 followed from the integration finding.

## Testing (QE)
- `npm run check` (qe-1, final re-run on the last tip): exit 0. Web 249, domain 22, database 190, knowledge and OpenSpec 0 problems.
- e2e: 48/48 with `--workers=1`. `visual:compare`: 2 passed, the members screenshots in the 1–12% band (seed data).
- Type check: exit 0 after every merge.
- Screens (qe-2, browser, 360px, 320px and 768px, light and dark): FB-7 v2 passed all acceptance lines; FB-2, FB-4 and FB-5 passed on an earlier pass. Screenshots are in the integration screenshot folder of the run: `/private/tmp/claude-501/s/421649157367/scratchpad/integ-shots/`.

## Review and merge (TL)
- FB-2: a test-setup fault and a silent default in `trialMembers` (a member without a membership row defaulted to `member`) were caught by QE; the default became a thrown error. The card's `role="alert"` line did not match the code (`role="status"` in the existing save-error path) and was corrected.
- FB-1: the dev's first fixtures needed a repair commit and two gap tests were added before feat.
- FB-7: a column cap that did not bind was replaced by a markup change after a stakeholder decision.
- Every merge was checked against the card's file list with a merge-base diff, test commit before feat, no `.only`, `.skip` or debug output, and the migrations were compared byte for byte with design.md.

## Open items and risks
- **Not verified:** the browser checks of `Đổi ảnh`, `Gỡ ảnh bìa` and the challenge join text: the seed does not reach them (covered by unit tests only).
- **Not verified:** the vice-lead states in the prototype: the seed has no vice lead, so `visual:compare` does not render them.
- **Known limitation (not a blocker):** an unmarked member's row at 320px has a 43px-wide schedule summary (4 lines). It is unchanged from before this change; a later change may widen unmarked rows.
- Migrations `20261128002300` and `20261128002400` are not applied to `calis-dev` or `calis-prod`; apply with `supabase db push --dry-run` first, before pushing `main` (CLAUDE.md › Git).
- A vice lead can change the leader's level default through `set_level_plan` (approved).
- Manual checks by design (M1): the storage half of "Vice lead removes the group cover" and "Vice lead sees commitment photos" cannot run in PGlite (the storage policies live in `supabase_only` migrations). Who: the stakeholder, on `calis-dev` after `supabase db push`: appoint a test account, remove the cover (object gone from `group-media`), open a member's commit before photo (loads from `challenge-photos`), and check a plain member is denied. Not run; not yet accepted.
- Backup branches still present (the stakeholder decides): `fb-1-backup-d375d97`, `fb-2-backup-5d1a0a8`, `fb-7-backup-5e902a5`.
- Operations once deployed: the stand-in signs in with Google and joins with a code Phi Le creates; Phi Le opens Giao bài › Thành viên › that person › `Đặt làm vice lead`.

## Decisions for you
- Merge change/vice-lead into main? Push? Version bump or tag? Apply the two migrations to `calis-prod` before the push?
- Run M1 on `calis-dev` yourself, or accept it as a risk?
- Delete the three backup branches?
