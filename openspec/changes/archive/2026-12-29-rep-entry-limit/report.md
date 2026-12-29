# Report: rep-entry-limit
Date: 2026-12-29 · Branch: change/rep-entry-limit · Result: ✅ done on the branch; ⚠️ work left for the stakeholder: not merged into `main`, not pushed, migration 002900 not applied to calis-dev or calis-prod
Models: Team Lead Opus 5.6 · PO Opus 5.5 medium · SA skipped (small change) · TL Sonnet 5.5 medium · devs Haiku 5.5 low · QEs Haiku 5.5 low · overrides: none

## What users see change
- One `Ghi` in a total challenge (`Số hôm nay`) or a progress challenge (`Kết quả mới`) takes at most 10.000. Exactly 10.000 is allowed; the limit is per entry, so several entries on one day still add up.
- Above 10.000 the form disables `Ghi` and shows `Mỗi lần ghi tối đa 10.000 rep.`; the line goes away when the number is corrected.
- The database refuses the same entry with that text, saves nothing and posts no ranking event. `NaN` is refused too. Check-in challenges and saved entries do not change.
- The prototype behaves the same.
- Older iPhone builds (build 2) show the generic error `Có lỗi xảy ra, thử lại sau nhé.` and nothing is saved.

## BR (PO): scenarios
| Scenario | Test | Result |
|---|---|---|
| Form refuses an entry above 10.000 | `apps/web/src/features/community/rep-entry-limit.test.tsx` | passed |
| An entry of exactly 10.000 is saved | `supabase/tests/rep-entry-limit.test.ts` | passed |
| Database refuses an entry above 10.000 | `supabase/tests/rep-entry-limit.test.ts` | passed |
| Several entries on one day still add up | `supabase/tests/rep-entry-limit.test.ts` | passed |
| Earlier checks keep their message | `supabase/tests/rep-entry-limit.test.ts` | passed |

Spec review (SA): skipped by decision (small change); the stakeholder approved the BR.

## EA (SA): key decisions
- The limit is in `log_challenge`, not in a table constraint, so saved entries above 10.000 stay.
- One migration `20261128002900_rep_entry_limit.sql`: the 002600 body plus one block after the running check and before the first ranking read; no grant, revoke or drop (QE diffed the bodies).
- `MAX_ENTRY` and `entryLimitError` in `challengeState.ts`; the line is a separate block after the `Ghi` row, so the row layout does not change.

## FB (TL): work split
| FB | Lane | Dev | QE | Fix rounds | Merge | Model (dev · QE) |
|---|---|---|---|---|---|---|
| FB-1 | db, ui, proto, e2e | dev-1 | qe-1 | 0 | 952a585 | Haiku 5.5 low · Haiku 5.5 low |

## Testing (QE)
- FB-1: QE PASS (both types and the prototype checked on screen; body diff and four mutations checked).
Run by the Team Lead on 1308d54, 2026-12-29 17:40 to 17:44 (load 5 at the start, about 16 at the end).
- `npm run check`: exit 0 in 94 s. Knowledge 44 files, 0 problems; OpenSpec 16/16; type check green; web 382/382 in 38 files; domain 22/22; database 288/288 in 23 files.
- e2e: 69/69 with 3 workers in 2.6 min, visual comparison included: challenges 10.6% light and 10.4% dark, ranking 6.2% and 5.2%, calendar-details 12.9% and 12.0%.
- No breaker ran: no new flow.

## Review and merge (TL)
- The migration body equals the 002600 body plus the one block. The migration header comment line was added at the merge as in the other migrations.
- The Team Lead accepted the line as a separate block after the row instead of a fragment.
- Escaped defects: none.

## Open items and risks
- Zero and negative values are stopped only by the form; the database still accepts them (not in scope).
- The text says `rep` also for a progress challenge measured in seconds (decided as written).
- Older iPhone builds show the generic error for an entry above 10.000.
- Manual checks by design: the signed-in check in production after the deploy (the stakeholder, not run); the iPhone build 2 error (the stakeholder, not run).
- Production steps to be approved: backup, migration `20261128002900` on calis-dev and calis-prod (002600 to 002800 are live there), merge into main, push.

## Decisions for you
- Apply migration 20261128002900 to calis-dev, then calis-prod, after a backup?
- Merge change/rep-entry-limit into main? Push? Version bump or tag?
