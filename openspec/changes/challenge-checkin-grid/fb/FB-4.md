# FB-4 · Card: grid on commit challenges, replacing the progress bar
Dev: dev-2 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 4.1, 4.2, 4.3, 4.4 · Depends on: FB-2
## Goal
Show the `CheckinGrid` on a joined commit challenge's card in the order pill, grid, line, button, and remove the progress bar with its marker.
## Scenarios (test names, exact; append to `apps/web/src/features/community/checkin-grid.test.tsx`; text in `specs/challenges/spec.md`)
All `new`.
- One cell per challenge day (UI: 23 `listitem`s named `Ngày 1, …` to `Ngày 23, …` in a commit card)
- Checked cells match the day count (UI: 30 cells, 2 named `đã check-in`, text `2/23 ngày cần đạt`)
- Card order is pill, grid, line, button (`compareDocumentPosition` across the pill, the `list` named `Ngày check-in`, the text `0/23 ngày cần đạt · còn 28 ngày`, the button `Check-in hôm nay`)
- Grid shows a loading text (`challengeDays` returns a never-resolving promise; text `Đang tải ngày check-in…`)
- Grid load failure keeps check-in usable (`challengeDays` rejects; alert `Có lỗi xảy ra, thử lại sau nhé.`; no list; the button is enabled and `logChallenge` is called on tap)
- Grid appears right after joining (`challenges` first returns `joined:false`, then `joined:true` after `joinChallenge`; 30 cells appear without remount)
- Check-in marks today in the grid (second `challengeDays` result shows `hôm nay, đã check-in` after tapping `Check-in hôm nay`)
- Failed check-in leaves today unchecked (`logChallenge` rejects; cell 3 unchanged `hôm nay, chưa check-in`; alert; button enabled)
- Member who has not joined sees no grid (no `list` named `Ngày check-in`, `challengeDays` not called, button `Tham gia challenge` shown)
- Leader who has not joined sees no grid (`fakeApi(phi)`)
- Total challenge shows no grid (UI: no list)
- Progress challenge shows no grid (no list, `challengeDays` not called)
- Grid replaces the progress bar (no `.commit-progress`, no `[title^="Mốc"]`)
Consistency scenarios and the form are FB-5.
## Contract (copied from design.md › UI › Challenges.tsx, `ChallengeCard`; commit part only)
- Query: `const grid = useQuery({ queryKey: ['challenges', c.id, 'days'], queryFn: () => api.challengeDays(c.id), enabled: c.joined && (commit || c.type === 'consistency') });` (keep `|| c.type === 'consistency'` in `enabled`: FB-5 then needs no query change).
- Inside the existing `{p && (...)}` progress block, in this order:
  1. `<div className="sec-h"><h3>Tiến độ của bạn</h3>` plus the existing pill.
  2. Grid slot: `grid.isPending` → `<p className="small muted">Đang tải ngày check-in…</p>`; `grid.error` → `<p className="err" role="alert">{errorText(grid.error)}</p>`; `grid.data` → `<CheckinGrid days={grid.data} />`.
  3. The existing line `<p className="small"><b>{`${p.done}/${p.need} ngày`}</b> cần đạt · còn {p.daysLeft} ngày</p>`.
  4. The existing ended / not-possible messages.
  5. The check-in block (the one starting `{c.joined && running && (c.type === 'commit' || c.type === 'consistency') && (`) stays where it is in this FB. On a joined commit card nothing renders between the progress block and it (the team target, `Rời challenge` and the join section do not show), so the order pill, grid, line, button already holds. FB-5 moves it for consistency cards.
- Delete the `<div className="commit-progress">…</div>` (bar and minimum marker) and the two `.commit-progress` rules in `apps/web/src/shared/styles/app.css`.
- Unsaved input: none. A failed check-in does not invalidate the grid query.
- `Rời challenge`, the join section and the total/progress log row stay where they are.
## Files
Edit: `apps/web/src/features/community/Challenges.tsx`, `apps/web/src/features/community/checkin-grid.test.tsx`, `apps/web/src/shared/styles/app.css` (only delete the two `.commit-progress` rules) · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/photos.test.tsx`: its `core()` challenge builder, `open(tab)`, `openChallenge(name)`, and how it clicks `Tham gia challenge`. Reuse the `days(...)` helper, the mock and `h` already in `checkin-grid.test.tsx` (FB-2). Existing `group.test.tsx` test "shows commitment progress against days needed" must stay green unchanged.
## Test setup
Mock `../../shared/api` with `get api() { return h.api; }` (already in the file). The rendered `GroupScreen` tree reads only `api` from it; every method comes from `fakeApi()`: `me`, `feed`, `roster`, `challenges`, `challengeRanking`, `challengeDays`, `lessons`, `challengeParticipantPhotos`, `logChallenge`, `joinChallenge`, `uploadPhoto`, `leaveChallenge`, `createChallenge`, `exercises`, `today`. Override `challenges` and `challengeDays` per test (`vi.fn`). Fixture: `core({ joined: true, progress, startDay: '2026-11-13', endDay: '2026-12-05', ... })` for 23 days; `TODAY` is `2026-11-26`. Joined and running needs `joined: true` and today inside start..end.
## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-4): grid on commit challenge card`
2. Implement until green; run the type check. Commit: `feat(FB-4): grid replaces progress bar on commit card`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/checkin-grid.test.tsx src/features/community/group.test.tsx src/features/community/photos.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
## Reach
App start page (trial: `npm start`, http://localhost:5173) → member switcher: Đông → tab Nhóm → tab Challenge → row "Thử thách 23 ngày"; then back → row "Core 30 ngày". (Before FB-6 the seed rows are the existing ones.)
## Acceptance (QE checks each line)
- [ ] All 13 scenarios above exist with exact names and pass; the earlier FB-2 test still passes; `group.test.tsx` and `photos.test.tsx` green and unedited.
- [ ] `npm run typecheck` green.
- [ ] Card as Đông in "Thử thách 23 ngày": order pill → grid → line `12/23 ngày cần đạt · còn 10 ngày`; the pill reads `Không thể đạt 96%`; no element with `title` starting `Mốc`; no `.commit-progress` in the DOM.
- [ ] Card as Đông in "Core 30 ngày": grid then line then `Check-in hôm nay`; the button is still present and works.
- [ ] Grid computed style at 320, 360 and 768px, light and dark: `ol.checkin-grid` `display` is `grid` with 10 columns; each `li` is at least 22px wide and 22px tall (at 320px about 22px, at the 480px app width about 38px); `li.done` `background-color` equals the computed `background-color` of `.profile-strip i.done` on the Tôi tab (read both in the browser); `li.today` has `outline` 2px solid the same colour; font-size of the numbers is at least 11px; no horizontal page scroll.
- [ ] Cells are not focusable and not buttons; clicking a past cell sends no request (network panel or `logChallenge` mock).
- [ ] Only the three files in Files changed.
## Rules that apply
- `docs/ui-spec.md`: a fact appears once per screen (the bar is removed, the line stays); read-only cells are exempt from 44px but keep the 11px text floor; no orange for missed, no ✓.
- No business rule in the client: states come only from `challengeDays`.
- Insert by content: the progress block is the one that starts `{p && (`; do not rely on line numbers.
