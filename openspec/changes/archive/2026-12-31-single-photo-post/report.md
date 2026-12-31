# Report: single-photo-post
Date: 2026-12-31 · Branch: change/single-photo-post (cut from 51bc18c, main 7d2e987 merged in) · Result: ✅ merged into `main` and pushed on 2026-12-31 (web deploy)
Models: Team Lead Opus 5.6 · PO none (fast lane, the stakeholder's sentence is the BR) · SA none · TL Sonnet 5.5 medium · dev Haiku 5.5 low · QE Haiku 5.5 low · overrides: none known (models from the agent definitions)

## What users see change
- One tap on `Đăng ảnh` posts one photo, even if it is tapped twice very quickly, from the Album tab and from Bảng tin. Before, a fast double tap posted two identical photos.
- After a failed upload, tapping `Đăng ảnh` again posts. A second, different photo posts normally.

## BR: scenarios
| Scenario | Test | Result |
|---|---|---|
| Double tap on Đăng ảnh in the Album posts one photo | `apps/web/src/features/community/single-photo-post.test.tsx` | passed |
| Double tap on Đăng ảnh from Bảng tin posts one photo | same | passed |
| A failed post can be tapped again | same | passed (already held) |
Approval: the stakeholder's own words, "sửa luôn lỗi bấm đúp đăng ảnh hai lần đi". Spec review: none.

## EA (TL, `design.md`): key decisions
- A `useRef<File | null>` guard in `PhotoPost`: a tap is refused while `posting.current === file`; only `onError` resets it. Not released at settle: `PhotoPost` stays mounted after a success, so a settle-time release could let a late tap post the same file again.
- The check is a Vitest test that fires both clicks in one synchronous `act`, because `userEvent.dblClick` lets React catch up between clicks and can pass on the broken code.
- Prototype: no change; its handler posts and clears the pending photo in one synchronous step.

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model (dev · QE) |
|---|---|---|---|---|---|
| FB-1 guard in `PhotoPost` | dev-1 | qe-2 | 0 | 4dfab4d | Haiku 5.5 low · Haiku 5.5 low |

## Testing (QE)
- FB-1: 26/26 tests in 3 files, 3/3 scenarios. Red run before the fix: the two double-tap tests failed with `uploadPhoto` called 2 times instead of 1.
- Real browser, trial mode, 360 px: a double-click on the fixed code adds 1 photo in the Album and 1 post on Bảng tin; on the unfixed code it added 2 in each. Not checked: the `Hủy` path.
- Final suite: `npm run check` exit 0 (web 407/407 in 42 files, domain 22/22, database 289/289 in 23 files, type check green), Playwright 69/69 with 3 workers; 2026-12-31 19:11 to 19:13 on 7d24738, whose app code is what was merged.

## Review and merge (TL)
- The diff matches the card (4 insertions, 3 deletions in `GroupScreen.tsx`, plus the new test file).
- Escaped defects: a double tap on `Đăng ảnh` posted two photos → should have been caught by a test that double-clicks the form's button; none existed (`photos.test.tsx` taps once) → check added: `single-photo-post.test.tsx`, which fails on the code before the fix (shown red).

## Open items and risks
- About 15 other buttons start a request on tap with only an `isPending` guard (or none), so the same gap may exist. Likely not idempotent: `Challenges.tsx` (check-in, add rep, join, create), `LibraryPanel.tsx` (duplicate, save lesson, save combo), `AssignScreen.tsx` (save), `CalendarScreen.tsx` (`Hoàn thành buổi tự tập`, park check-in), `SessionsScreen.tsx` (check-in), `ProfileScreen.tsx` (`Lên bậc`, save schedule), `JoinGroup.tsx` (join), `MembersPanel.tsx` (invite code). The database refuses some of these a second time (for example a second check-in the same day). For the stakeholder to decide; a general fix could be a small shared guard hook plus a double-click test per risky button.
- The group cover picker (`upload.mutate` from a file picker) probably has the same gap; not checked.
- The iPhone app gets the fix in the first build after 0.5.2 (4); none is planned.

## Decisions for you
- Merge change/single-photo-post into main and push (web deploy): approved in your words "sửa xong thì deploy lên web luôn", after a green suite; done on 2026-12-31. No migration.
- Fix the other buttons in a separate change?
