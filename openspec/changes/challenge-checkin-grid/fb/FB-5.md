# FB-5 · Card: consistency grid and summary line, create form target
Dev: dev-1 · QE: qe-2 · Wave: 3 · Lane: [ui] · Tasks: 5.1, 5.2, 5.3, 5.4 · Depends on: FB-4
## Goal
Show the grid and the line `{x}/{target} ngày` on a joined consistency challenge, and ask for `Mục tiêu (số ngày)` in the create form.
## Scenarios (test names, exact; append to `apps/web/src/features/community/checkin-grid.test.tsx`; text in `specs/challenges/spec.md`)
All `new`.
- Consistency challenge shows the grid (UI: consistency fixture joined, `challengeDays` with days 1 and 3 `done`, 2 `missed`, 4 `missed`, 5 `today_open`; list named `Ngày check-in` shown)
- Consistency summary line shows the target (`myCheckins: 2`, `target: 26`; order list → text `2/26 ngày` → button `Check-in hôm nay`; no status pill, i.e. no `Đang thực hiện`/`Đã đạt yêu cầu`/`Không thể đạt`)
- Leaving a consistency challenge hides the grid (after tapping `Rời challenge`, `leaveChallenge` called and `challenges` returns `joined:false`; no list)
- Old consistency challenge without a target (`target: null`, `myCheckins: 2` → text `2 ngày đã check-in`)
- Create form asks for a consistency target (as leader, open the create form, choose type `Chăm chỉ (số ngày)`; field `Mục tiêu (số ngày)` appears; empty, `0`, `2.5` → `Tạo challenge` disabled; `26` with a name → enabled)
- Create consistency challenge with a target (`createChallenge` called with an object containing `type: 'consistency', target: 26`; a joined fixture with `myCheckins: 0`, `target: 26` shows `0/26 ngày`)
## Contract (copied from design.md)
`Challenges.tsx`, `ChallengeCard` (the query from FB-4 already has `enabled: c.joined && (commit || c.type === 'consistency')`):
- The progress section shows when `c.joined && (commit ? p : c.type === 'consistency')`. In this order:
  1. `<div className="sec-h"><h3>Tiến độ của bạn</h3>` plus the existing pill (commit only; consistency has the heading alone).
  2. Grid slot (same three states as FB-4).
  3. Line: commit unchanged; consistency with target: `<p className="small"><b>{`${x}/${c.target} ngày`}</b></p>`; consistency without target: `<p className="small"><b>{`${x} ngày`}</b> đã check-in</p>`; `x = c.myCheckins ?? 0`.
  4. Commit only: the ended / not-possible messages.
  5. The check-in block, moved here from its current place (the block starting `{c.joined && running && (c.type === 'commit' || c.type === 'consistency') && (`), unchanged inside; delete it from the old place.
- `Rời challenge`, the join section and the total/progress log row stay where they are.

`ChallengeForm`:
- After the `f.type === 'total'` block, add `{f.type === 'consistency' && <label className="field"><span>Mục tiêu (số ngày)</span><Input type="number" inputMode="numeric" min={1} step={1} value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>}`.
- `NewChallenge.target` (the `target:` line in `create`'s mutation) becomes `f.type === 'total' && f.target ? Number(f.target) : f.type === 'consistency' ? Number(f.target) : null`.
- `valid` also requires `(f.type !== 'consistency' || (Number.isInteger(Number(f.target)) && Number(f.target) > 0))`.
- `Tạo challenge` stays disabled until the target is a whole number above 0 (existing pattern, no extra text).

`apps/web/src/shared/labels.ts`, `errorText`: add before the line containing `m.includes('not running')`: `if (m.includes('target in whole days')) return 'Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.';`
## Files
Edit: `apps/web/src/features/community/Challenges.tsx`, `apps/web/src/shared/labels.ts`, `apps/web/src/features/community/checkin-grid.test.tsx` · Touch nothing else.
## Pattern to follow
The tests FB-4 appended to `checkin-grid.test.tsx` (mock, `days(...)` helper, `openChallenge`); `photos.test.tsx` test "Creating challenges" for the leader's create form (`fakeApi(phi)` and how it picks a type). Use the type `<select>` option label as the form shows it: `Chăm chỉ (số ngày)`; read `ChallengeForm` for the exact option text before you write the test.
## Test setup
Same as FB-4 (mock `../../shared/api`, `fakeApi`, override `challenges` and `challengeDays` per test). Consistency fixture: `{ ...core(), type: 'consistency', minRate: null, penalty: null, progress: null, target: 26, myCheckins: 2, joined: true, startDay: '2026-11-22', endDay: '2026-12-21' }` (today `2026-11-26` is day 5). For the leave test, `challenges` returns `joined:true` first and `joined:false` after `leaveChallenge` (a `mockResolvedValueOnce` chain or a flag).
## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-5): consistency grid and target form`
2. Implement until green; run the type check. Commit: `feat(FB-5): consistency grid, summary line, create form target`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/checkin-grid.test.tsx src/features/community/group.test.tsx src/features/community/photos.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
## Reach
App start page (trial `npm start`, http://localhost:5173) → member switcher: Đông → tab Nhóm → tab Challenge → row "Chăm chỉ 30 ngày" (exists after FB-6 is merged; before that, QE uses the unit tests plus the form). Leader form: member Phi Le → tab Nhóm → Challenge → button to create a challenge → type `Chăm chỉ (số ngày)`.
## Acceptance (QE checks each line)
- [ ] The 6 scenarios exist with exact names and pass; FB-2 and FB-4 tests, `group.test.tsx` and `photos.test.tsx` stay green.
- [ ] `npm run typecheck` green.
- [ ] A joined consistency card reads: heading `Tiến độ của bạn` (no pill) → grid → `{x}/{target} ngày` (or `{x} ngày đã check-in` without a target) → `Check-in hôm nay`.
- [ ] A commit card is unchanged from FB-4 (pill, grid, line, button, same order); a total or progress card still shows its `Ghi` row and no grid.
- [ ] Form: `Mục tiêu (số ngày)` appears only for type `Chăm chỉ (số ngày)`; the field is a number input with `min=1`, `step=1`; it is not shown for the other types.
- [ ] `errorText` returns `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.` for a message containing `target in whole days`.
- [ ] At 320 and 360px, light and dark, the consistency card has no horizontal scroll and the form field is at least 44px tall (a form input is tappable).
- [ ] Only the three files in Files changed.
## Rules that apply
- `docs/ui-spec.md`: tappable form controls are at least 44px; a fact appears once per screen.
- No business rule in the client beyond enabling the button; the database rejects an invalid target (FB-1).
- Insert by content: the form block follows the `f.type === 'total'` block; the check-in block is found by its opening condition, not by line number.
