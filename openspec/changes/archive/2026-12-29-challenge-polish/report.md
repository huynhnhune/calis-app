# Report: challenge-polish
Date: 2026-12-29 · Branch: change/challenge-polish · Result: ✅ done on the branch; ⚠️ work left for the stakeholder: not merged into `main`, not pushed, migration 002800 not applied to calis-prod
Models: Team Lead Opus 5.6 · PO Opus 5.5 medium · SA Opus 5.5 medium · TL Sonnet 5.5 medium · devs Haiku 5.5 low · QEs Haiku 5.5 low · overrides: none

## What users see change
- A consistency challenge's target may not be larger than its days, start and end included (equal is allowed). The create and edit forms disable the save button and show `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).`; the database refuses with the same sentence without the count.
- On edit the rule applies only when the type, the target, the start or the end changes: an older challenge with a larger target can still be renamed.
- The commit type reads `Cam kết (ảnh trước/sau)` in the create and edit forms.
- `Rời challenge` asks first (`Rời challenge này?`, `Thôi` / `Xác nhận rời`); one request however often it is tapped; an error stays in the dialog.
- At 320px the two dates in a form row stack, `n thành viên` never wraps and long challenge names wrap.
- Two challenges may share a name (no change).

## BR (PO): scenarios
17 scenarios in `specs/challenges/spec.md` (11 owned by the FBs, 6 already hold in the modified requirement). Every scenario name was found in a test title (checked by script on 2026-12-29).

| Scenario | Test file | Result |
|---|---|---|
| Create form refuses a target above the days | `apps/web/src/features/community/challenge-polish.test.tsx` | passed |
| Target equal to the days is allowed | `supabase/tests/challenge-polish.test.ts` | passed |
| Edit form refuses a shorter end below the target | `challenge-edit-form.test.tsx` | passed |
| Database refuses a target above the days | `supabase/tests/challenge-polish.test.ts` | passed |
| Older challenge with a larger target keeps it | `supabase/tests/challenge-polish.test.ts` (exact, on a running challenge with start day -5); extras on an upcoming challenge: `challenge-edit-form.test.tsx` (`(upcoming)`) and `challenge-polish.test.ts` (`(upcoming, database)`) | passed |
| Commit type reads Cam kết (ảnh trước/sau) | `challenge-edit-form.test.tsx` (exact); `challenge-polish.test.tsx` (`(create form)`) | passed |
| Rời challenge asks first · Thôi keeps the participation · Double tap on Xác nhận rời sends one request · Leave error stays in the dialog | `challenge-polish.test.tsx` | passed |
| Leaving a consistency challenge hides the grid | `checkin-grid.test.tsx` | passed |
| Five scenarios that already hold (Consistency challenge shows the grid, Consistency summary line shows the target, Rejoining keeps earlier check-ins, Total and Progress challenge show no grid, Grid replaces the progress bar) | `checkin-grid.test.tsx`, `supabase/tests/challenge-checkin-grid.test.ts`, `e2e/journeys.spec.ts` | passed |

Spec review (SA): see `spec-review.md` if present; the stakeholder approved the readings on a question card on 2026-12-29.

## EA (SA): key decisions
- D1: the target rule lives in `create_challenge` and `update_challenge`, not in a table constraint (older rows keep their target). One migration, `20261128002800_challenge_target_within_days.sql`; 002600 and 002700 are not edited.
- D2: a new database message; the web maps it to `Mục tiêu không được lớn hơn số ngày của challenge.`
- D3: layout CSS in `app.css` (`.date-row`, `.group-cover-count`, `.ch-n`, `.screen-head h2`, `.group-cover-bar`).
- D4: `CHALLENGE_TYPE_NAME` in `challengeState.ts`. D5: the leave dialog follows `ChallengeLeadControls`.
- Amendment (2026-12-29): on edit the form applies the rule only when type, target, start or end differs from the opened challenge (`draftTargetError(opened, d)`), the same four triggers as the database.

## FB (TL): work split
| FB | Lane | Dev | QE | Merge |
|---|---|---|---|---|
| FB-1 migration, tests | [db] | dev-1 | qe-1 | 9ed1bd5 |
| FB-2 edit form, type name, labels, CSS | [ui] | dev-2 | qe-2 | e20f48d |
| FB-3 create form, leave dialog, e2e layout checks | [ui][e2e] | dev-2 | qe-2 | e756e3a |
| FB-4 prototype, demo | [proto] | dev-3 | qe-2 | b16a08e |

Fix rounds: FB-2 one (the older-challenge rule), FB-3 two test corrections after the first red commit, FB-1 one scenario-commit correction. Models: devs and QEs Haiku 5.5 low, TL Sonnet 5.5 medium, PO and SA Opus 5.5 medium.

## Testing (QE)
Run by the Team Lead on 9bcc0a7 at 17:04 on a quiet machine (logs in `~/claude-app-team/run-files/calis-app/2026-12-29/int2/`).
- `npm run check`: exit 0 in 61 s. Knowledge 44 files, 0 problems; OpenSpec 16/16; type check green; web 374/374; domain 22/22; database 279/279.
- e2e with 3 workers: 68/68 in 1.8 min.
- `visual:compare` with 1 worker: 2 passed. Challenges 10.7% light, 10.5% dark; challenge form 1.8% / 1.7%. `calendar-details` 13.0% light, on a screen this change does not touch (12.9% on main cc1cc3e, measured the same day, so not caused by this change).
- First run at 15:48 under load 36 to 47 (machine shared with another project): 13 web failures (timeouts, missing elements) in 8 files, all green on the quiet rerun, so environmental. `androidIcons.test.ts` timed out on main at that time too.
- Per FB: FB-1 nine mutations red; FB-2 and FB-3 screens checked by qe-2, layout checks seen red, two mutations red.
- Breaker (qe-3): no defect in this change.

## Review and merge (TL)
- FB-2: the card listed two tests that were never written; the card now lists the real titles. `draftTargetError` is covered through `draftValid` only.
- FB-1: three tests added after QE (older upcoming challenge, vice lead, member) assert real outcomes (nothing saved, version unchanged).
- FB-3: the leave error is proven only by a unit test.
- Escaped defects: none.

## Open items and risks
- Manual checks by design:
  - M-leave: the leave error with two people (the trial has one person per page). Who: the stakeholder or the Team Lead with two accounts. Accepted by the Team Lead.
  - M-ios: iPhone build 2 (it leaves at once and shows a generic error for a target above the days). Who: the stakeholder. Not run.
  - M-prod: the signed-in screens in production after the deploy. Who: the stakeholder. Not run.
- Production steps still to be approved by the stakeholder: backup of the production tables, migration `20261128002800` on calis-prod and calis-dev (002600 and 002700 are already in production since 14:27 on 2026-12-29), merge into main, push (Cloudflare Pages deploys from main).
- Gap found by the breaker, exists on main, not fixed: `Ghi` in a rep challenge has no upper limit. A 20-digit number is saved, distorts the group total and the ranking, and breaks the ranking row at 320px. Open question for the stakeholder; it needs its own BR.
- Observation, no fix: the violation of a null `start_day` in `create_challenge` raises a raw 23502 (waived earlier, recorded in the `edit-challenge` design).

## Decisions for you
- Merge change/challenge-polish into main? Push? Version bump or tag?
- Apply migration 002800 to calis-dev and calis-prod before the push, after a backup?
