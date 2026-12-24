# FB-5 · Appoint and mark the vice lead in Từng thành viên
Dev: dev-2 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 5.1–5.4 · Depends on: FB-1, FB-2

## Goal
The leader appoints or returns a vice lead from the member detail; the list marks vice leads; a vice lead's refused level change shows the Q10 text.

## Scenarios (test names, exact; all in `apps/web/src/features/assignments/members.test.tsx`, all new)
membership (specs/membership/spec.md)
- Leader appoints from the member detail
- Leader returns the vice lead from the member detail
- The appoint button is disabled while it saves
- Leader sees who the vice leads are
- No appoint button on the leader's own detail
- Vice lead sees no appoint button
- Appointing refused by the database shows the leader-only message
profile (specs/profile/spec.md)
- Vice lead sees no hidden body metrics · new · `fakeApi(dong)`, `memberDetail` of Leo with hidden metrics → no `Chỉ số cơ thể` section

Extra test (not a scenario; the scenario `Vice lead cannot change the leader's level` is owned by FB-1): `Refused level change on the leader shows the Q10 text`, the UI half from design.md › Test strategy.

## Contract (design.md › UI per touched screen, rows "Từng thành viên list" and "Member detail")
- In `MemberScheduleRow`, after `<b>{member.name}</b>` add `{member.role === 'vice_lead' && <span className="small muted"> · Vice lead</span>}`.
- In `MemberDetailView`: read `useMe()`. Shown when `me.data?.role === 'leader' && member.role !== 'leader'`: a new row under the level row in the same Panel:
  `<ActionButton type="button" className="btn" disabled={vice.isPending} onClick={() => vice.mutate(member.role !== 'vice_lead')}>{member.role === 'vice_lead' ? 'Thôi vice lead' : 'Đặt làm vice lead'}</ActionButton>`
- Mutation: `vice = useMutation({ mutationFn: (on: boolean) => api.setViceLead(member.user_id, on), onSettled: () => qc.invalidateQueries() })`.
- Error under it: `<p className="err" role="alert">{errorText(vice.error)}</p>`.
- Saving: disabled, no confirm. Hidden for vice leads and on the leader's own detail. The label flips when `member-schedules` refetches (`MemberSchedule.role` exists since FB-2).
- Refusal texts via `errorText` (FB-2): `only the group leader can do this` → `Chỉ trưởng nhóm làm được việc này.`; the Q10 message → `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`

## Files
Edit: `apps/web/src/features/assignments/MembersPanel.tsx`, `apps/web/src/features/assignments/members.test.tsx`
Touch nothing else.

## Pattern to follow
`members.test.tsx` `membersTab()` helper and its existing level-change tests; `MembersPanel.tsx` existing `level` mutation and its `level.error` alert for the mutation shape.

## Test setup
- Mock: `vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`, as the file has today (the rendered `AssignScreen` tree reads only `api`).
- `api` methods the tree calls, all in `fakeApi`: `me`, `memberSchedules`, `memberDetail`, `levelPlans`, `activeInvite`, `setLevel`, `leaderSetTrainingDays`, `setLevelPlan`, `createInvite`, `setViceLead`; and `AssignScreen`'s own `planOverview`, `assignmentOverview`, `lessons`, `combos`, `exercises`, `roster`, `today`.
- Fixtures: rows of Phi Le (`leader`), Đông, Leo, Becky; `memberSchedules` rows need the required `role` (FB-2 added `role: 'member'` to the two existing fixtures).
- Flip tests: `memberSchedules` uses `mockResolvedValueOnce` (Đông `member`), then `mockResolvedValue` (Đông `vice_lead`).
- Expected calls: `setViceLead` called with `('dong', true)`, then `('dong', false)`. Disabled test: `setViceLead` returns a never-resolving promise. Refused test: `setViceLead` rejects `new Error('only the group leader can do this')`.
- Row marks: rows of Đông and Leo read `Vice lead`, Becky's and Phi Le's do not. Q10 UI test: `fakeApi(dong)`, `setLevel` rejects `new Error("the vice lead cannot change the leader's level or days")` on Phi Le's row → alert `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`
- Keep the file's `// spec:` header; add the requirement names covered.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-5): appoint vice lead in the member detail`
2. Implement until green; run the type check. Commit: `feat(FB-5): vice lead button and marks in Từng thành viên`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/assignments/members.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`

## Reach (for screen acceptance lines)
- Từng thành viên list: tab Giao bài → `Thành viên`.
- Member detail: Giao bài → `Thành viên` → `Xem hồ sơ Đông`.

## Acceptance (QE checks each line)
- [ ] Every scenario name above appears as a test title in `members.test.tsx` and passes (`grep` each).
- [ ] The button text is exactly `Đặt làm vice lead` / `Thôi vice lead`; the row mark exactly ` · Vice lead` after the name.
- [ ] The button is hidden on the leader's own detail and for `fakeApi(dong)`.
- [ ] In trial mode as Phi Le: the button sits under the level row of Đông's detail, its height is at least 44px at 360px (`getBoundingClientRect().height`), light and dark, and it flips to `Thôi vice lead` after pressing.
- [ ] Only `MembersPanel.tsx` and `members.test.tsx` changed (`git diff --stat`).

## Rules that apply
- Business rules live in the database; the button only calls `setViceLead`.
- Every test carries its scenario's exact name; `test(` commit before `feat(`.
- `docs/ui-spec.md`: 44px tap targets, same button style as the neighbouring row buttons.
