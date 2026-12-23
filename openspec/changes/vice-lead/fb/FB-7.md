# FB-7 · Member row keeps its schedule readable with the Vice lead mark at 360px
Dev: dev-1 · QE: qe-2 · Wave: 3 (integration fix, after FB-1 to FB-6) · Lane: [ui] · Tasks: 7.1–7.4 (added to tasks.md as group 7; Close becomes group 8) · Depends on: FB-5

## Goal
In Giao bài › Thành viên, a row marked ` · Vice lead` must keep a readable schedule column at 360px; the name and mark may wrap, the schedule summary must not.

## Scenarios (test names, exact)
- Leader sees who the vice leads are (specs/membership/spec.md) · already holds (FB-5 test stays green; behaviour and texts unchanged)
- Vice lead mark does not hide the schedule summary · new (a DOM test, `members.test.tsx`; the layout itself is checked in the browser by QE)

## Finding (qe-2, integration, trial mode, 360px light)
After appointing, Đông's row collapses: the grid `.mem-plan-main { grid-template-columns: auto minmax(0, 1fr) auto }` (`apps/web/src/shared/styles/app.css`, near line 243) gives the first column (avatar + name + mark button `.mem-open`) its full unwrapped width, so the summary column (`Lịch riêng · Tập T2 · T5 · T7`) is squeezed to ~10px and wraps one letter per line, and the name wraps to `Đông · Vice / lead`. Screenshots: `/private/tmp/claude-501/s/421649157367/scratchpad/integ-shots/qe2-360-light-leader-members-vice-mark.png` (broken) and `.../qe2-360-light-leader-members-before-vice-dong.png` (before).

## Contract
No change to texts, buttons, permissions, data or the `Api`. Row layout only.
- The row markup in `MemberScheduleRow` keeps the same elements: `.mem-plan-main` containing the `.mem-open` button (Avatar + name `<b>` + ` · Vice lead` mark + chevron), the `<p className="small muted mem-plan-summary">`, and the level select.
- The fix may use CSS in `app.css` (preferred, the layout lives there) and/or a className on the existing elements in `MembersPanel.tsx`. Keep it small. A suggested approach: let the first grid column shrink (`minmax(0, max-content)` capped so the summary column gets at least ~110px), let the name span wrap (`.mem-open > span { min-width: 0; overflow-wrap: anywhere }`), and optionally put the mark on its own line inside the span.
- Measure, do not guess: after the change, at 360px the `.mem-plan-summary` of a marked row has `getBoundingClientRect().width >= 100` and its text is not one letter per line (its height is at most 3 lines of `.small` text).

## Files
Edit: `apps/web/src/features/assignments/MembersPanel.tsx` (row layout only), `apps/web/src/shared/styles/app.css` (only the `.mem-plan-main` and `.mem-open` rules), `apps/web/src/features/assignments/members.test.tsx` (add one test).
Touch nothing else. (The Team Lead's note named only MembersPanel.tsx and its test; the grid rule is in `app.css`, so this card adds that file. If the fix can be done in `MembersPanel.tsx` alone, leave `app.css` untouched.)

## Pattern to follow
The existing marks test in `members.test.tsx` ("Leader sees who the vice leads are") for the fixtures and `membersTab()`; the neighbouring `.mem-*` rules in `app.css`.

## Test setup
- Same mocks and fixtures as the rest of `members.test.tsx` (`fakeApi(phi)`, `memberSchedules` with Đông `role: 'vice_lead'`, `own_plan: true`).
- New test "Vice lead mark does not hide the schedule summary": render the Từng thành viên list; find Đông's row (`getByRole('button', { name: 'Xem hồ sơ Đông' })` and its `closest('li')`); expect inside the same `.mem-plan-main` container: the name `Đông`, the text ` · Vice lead`, and the summary `.mem-plan-summary` with text containing `Lịch riêng` and `Tập`; and expect the summary element is not inside the `.mem-open` button.
- Keep the file's `// spec:` header.

## Steps
1. Write the test; run it. It may already be green (DOM-only), say so; the real check is the browser. Commit: `test(FB-7): vice lead mark does not hide the schedule summary`
2. Fix the layout; run the test file and the type check. Commit: `fix(FB-7): keep the member schedule readable beside the vice lead mark`
3. In trial mode (`npm start`, :5173) check by hand at 360px light and dark and record the measured summary width in the handoff.

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/assignments/members.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`

## Reach
Trial picker → Phi Le (trưởng nhóm) → Giao bài → Thành viên → Xem hồ sơ Đông → Đặt làm vice lead → ← Thành viên; look at Đông's row.

## Acceptance (QE checks each line; qe-2 browser re-check at 360px light and dark, plus the unit file)
- [ ] The test titled `Vice lead mark does not hide the schedule summary` exists (`grep`) and passes; `Leader sees who the vice leads are` still passes; the whole `members.test.tsx` passes.
- [ ] At 360px, light and dark, Đông's marked row: `.mem-plan-summary` computed width >= 100px, text reads `Lịch riêng · Tập T2 · T5 · T7` on at most 3 lines, no letter-per-line wrapping. Screenshot opened.
- [ ] The name and ` · Vice lead` mark may wrap onto two lines; both stay fully visible, nothing is clipped.
- [ ] The level select, the chevron and the `Xem hồ sơ Đông` button stay inside the row (no horizontal scroll: `document.documentElement.scrollWidth <= 360`); the button's height stays >= 44px.
- [ ] An unmarked row (for example Leo) looks the same as before at 360px (width of its summary within 2px of the pre-fix value).
- [ ] The same rows at 320px and 768px are not worse: no overlap, no horizontal scroll.
- [ ] Texts, buttons, permissions and data unchanged (`git diff` touches only the three files).

## Rules that apply
- Visual lines name the element, property, value and viewports; measured, not assumed (`docs/ui-spec.md`: 44px tap targets).
- `test(` commit before `fix(` commit.
