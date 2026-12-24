# FB-7 · Vice lead row: name and mark on their own line
Dev: dev-1 · QE: qe-2 · Wave: 3 (integration fix, after FB-1 to FB-6) · Lane: [ui] · Tasks: 7.1–7.4 (added to tasks.md as group 7; Close becomes group 8) · Depends on: FB-5

## Goal
In Giao bài › Thành viên, a row marked ` · Vice lead` puts the name and the mark on their own line, above the schedule summary, the level select and the button, so the schedule stays readable at 360px and 320px.

## Scenarios (test names, exact)
- Leader sees who the vice leads are (specs/membership/spec.md) · already holds (FB-5 test stays green; behaviour and texts unchanged)
- Vice lead mark does not hide the schedule summary · new (a DOM test, `members.test.tsx`; the layout itself is checked in the browser by QE)

## Finding (qe-2, integration, trial mode, 360px light)
After appointing, Đông's row collapses: the grid `.mem-plan-main { grid-template-columns: auto minmax(0, 1fr) auto }` (`apps/web/src/shared/styles/app.css`, near line 243) gives the first column (avatar + name + mark button `.mem-open`) its full unwrapped width, so the summary column (`Lịch riêng · Tập T2 · T5 · T7`) is squeezed to ~10px and wraps one letter per line, and the name wraps to `Đông · Vice / lead`. Screenshots: `/private/tmp/claude-501/s/421649157367/scratchpad/integ-shots/qe2-360-light-leader-members-vice-mark.png` (broken) and `.../qe2-360-light-leader-members-before-vice-dong.png` (before).

## Contract
No change to texts, buttons, permissions, data or the `Api`. Row layout and markup of the vice-lead row only.
- In the vice-lead row (`member.role === 'vice_lead'`) the name `<b>` and the ` · Vice lead` mark are on their own line, a block above the row of schedule summary, level select and button. The row gets a class (for example `mem-row-vice`) and a name-line container (for example `mem-name-line`) holding the `.mem-open` button with Avatar, name, mark and chevron.
- The unmarked row (Leo, Becky, Phi Le) is unchanged: same markup, same grid `.mem-plan-main { grid-template-columns: auto minmax(0, 1fr) auto }`.
- The earlier approach, a `.mem-row-vice .mem-plan-main` grid rule with a ~120px cap on the first column, is replaced by this layout. Remove the cap rule from `app.css`; add only the rule for the name line (a full-width block row, the name and the mark may wrap onto at most two lines).
- Below the name line, the summary and the level select keep the existing three-part grid or a two-column grid (`minmax(0, 1fr) auto`), the dev chooses; the `.mem-plan-summary` has at least 100px at 360px and 320px.
- Measure, do not guess (computed values at 360px and 320px).

## Files
Edit: `apps/web/src/features/assignments/MembersPanel.tsx` (the class and the markup of the vice-lead row only), `apps/web/src/shared/styles/app.css` (only the rules for that row: remove the 120px cap, add the rule for the name line), `apps/web/src/features/assignments/members.test.tsx` (keep the existing test, add the DOM assertion below).
Touch nothing else.

## Pattern to follow
The existing marks test in `members.test.tsx` ("Leader sees who the vice leads are") for the fixtures and `membersTab()`; the neighbouring `.mem-*` rules in `app.css`.

## Test setup
- Same mocks and fixtures as the rest of `members.test.tsx` (`fakeApi(phi)`, `memberSchedules` with Đông `role: 'vice_lead'`, `own_plan: true`).
- Test "Vice lead mark does not hide the schedule summary": render the Từng thành viên list; find Đông's row (`getByRole('button', { name: 'Xem hồ sơ Đông' })` and its `closest('li')`). Expect: the name `Đông` and the text ` · Vice lead` are inside the same line container (the element that holds the `Xem hồ sơ Đông` button); that container is a child of the `li` and comes before (`compareDocumentPosition`) the `.mem-plan-summary`; the summary has `Lịch riêng` and `Tập` and is not inside the name-line container. The existing "Leader sees who the vice leads are" stays unchanged.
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
- [ ] At 360px and 320px, light and dark, Đông's marked row: the name and the ` · Vice lead` mark are each on one readable line or wrap onto at most two lines, none clipped, on their own line above the schedule row. Screenshots opened.
- [ ] `.mem-plan-summary` computed width >= 100px at 360px and 320px, text reads `Lịch riêng · Tập T2 · T5 · T7` on at most 3 lines, and its bounding box does not overlap the name line's box.
- [ ] No horizontal scroll at 360px and 320px (`document.documentElement.scrollWidth <= viewport width`); the `Xem hồ sơ Đông` button height >= 44px; the level select and chevron stay inside the row.
- [ ] Leo's row (unmarked) is unchanged: the same summary width within 2px at 360px.
- [ ] 768px is not worse: no overlap, no horizontal scroll.
- [ ] Texts, buttons, permissions and data unchanged (`git diff` touches only the three files).

## Notes
- Stakeholder decision (asked and answered after qe-2's browser re-check failed): name and mark on their own line in the vice-lead row only.
- The first fix, a 120px cap on the first column, did not bind: the 100px summary minimum did. The cap is removed.
- At 320px the schedule summary was drawn over the name column: a defect of the earlier layout, fixed by this one.
- Known item for the report (QE, out of scope, not a blocker): Leo's unmarked row at 320px has a 43px summary (4 lines), unchanged from before this FB. The card keeps unmarked rows as they are; a later change may widen them.

## Rules that apply
- Visual lines name the element, property, value and viewports; measured, not assumed (`docs/ui-spec.md`: 44px tap targets).
- `test(` commit before `fix(` commit.
