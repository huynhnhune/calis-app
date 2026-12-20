# FB-2 · UI plumbing: API, types, fake API, CheckinGrid component, grid CSS
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: none
## Goal
Expose `challengeDays` and `myCheckins` through all three APIs, and add the read-only `CheckinGrid` component with its CSS, so later cards only wire it into the card.
## Scenarios (test names, exact; file `apps/web/src/features/community/checkin-grid.test.tsx`)
- Tapping a past cell checks in nothing (specs/challenges/spec.md) · new. Render `<CheckinGrid days={...} />` alone (no `GroupScreen`): `queryByRole('button', { name: /^Ngày 13/ })` is null; clicking the cell `Ngày 13, ...` calls no `api` method.
## Contract (copied from design.md)
`apps/web/src/shared/api/types.ts`:
```ts
export type CheckinDayState = 'done' | 'missed' | 'today_open' | 'today_done' | 'upcoming';
export interface CheckinDay { n: number; day: string; state: CheckinDayState }
```
- `Challenge` gains `myCheckins?: number | null;` with the doc comment `/** Consistency challenges the member has joined: their check-in day count (challenge_ranking value); otherwise null. */`. Optional so existing fixtures keep compiling.
- `Api` gains, next to `challengeRanking`: `/** The member's own day states for a joined commit or consistency challenge (challenge_days). */ challengeDays(id: string): Promise<CheckinDay[]>;`

`supabaseApi.ts` and `local/localApi.ts`, each right after `challengeRanking`:
```ts
challengeDays(id) { return rpc<CheckinDay[]>('challenge_days', { p_id: id }); },
```
Both `challenges()` return objects gain `myCheckins`:
- Supabase: `myCheckins: me && c.type === 'consistency' ? Number(ranking.find((r) => r.user_id === id)?.value ?? 0) : null`.
- Local: the same with `c.joined` and `current` (read the surrounding code and use the same variables the existing `progress`/`myRank` lines use).

`apps/web/src/test/fakeApi.ts`: add `challengeDays: vi.fn(async () => []),` after `challengeRanking`.

New `apps/web/src/features/community/CheckinGrid.tsx`: `export function CheckinGrid({ days }: { days: CheckinDay[] })`. It renders only `<ol className="checkin-grid" aria-label="Ngày check-in">` with one `<li>` per day. No `button`, `tabindex` or click handler. Labels (kept in this file):
- `done` → `đã check-in`, class `done`
- `missed` → `không check-in`, class `missed`
- `today_open` → `hôm nay, chưa check-in`, class `today`
- `today_done` → `hôm nay, đã check-in`, class `done today`
- `upcoming` → `chưa tới`, class `upcoming`

`<li aria-label={`Ngày ${d.n}, ${d.day.slice(8, 10)}/${d.day.slice(5, 7)}: ${label}`} className={cls}>{d.n}</li>`.

`apps/web/src/shared/styles/app.css`: add after the `.profile-strip i.today` rule (the one at `outline: 2px solid var(--flame)`; leave the later `.profile-strip i { flex: 0 1 24px ... }` rule and `.commit-progress` rules alone):
```css
.checkin-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: var(--sp-1); }
.checkin-grid li { aspect-ratio: 1; min-height: 22px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--surface-2); color: var(--fg); font-size: var(--fs-caption); line-height: var(--lh-caption); font-weight: 700; font-variant-numeric: tabular-nums; }
.checkin-grid li.upcoming { background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--muted); }
.checkin-grid li.done { background: var(--flame); color: var(--on-flame); }
.checkin-grid li.today { outline: 2px solid var(--flame); outline-offset: 1px; }
```
## Files
Create: `apps/web/src/features/community/CheckinGrid.tsx`, `apps/web/src/features/community/checkin-grid.test.tsx` · Edit: `apps/web/src/shared/api/types.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/shared/api/local/localApi.ts`, `apps/web/src/test/fakeApi.ts`, `apps/web/src/shared/styles/app.css` · Touch nothing else (not `Challenges.tsx`, not `labels.ts`).
## Pattern to follow
`apps/web/src/features/community/photos.test.tsx` for the test header and `vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`; keep that mock and `h`/`beforeEach(() => { h.api = fakeApi(); })` in the new file because FB-4 and FB-5 append tests to it. `apps/web/src/shared/api/supabaseApi.ts` `challengeRanking` line for the rpc style.
## Test setup
Header: `// spec: challenges (Check-in day grid, Check-in grid on the card, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — change challenge-checkin-grid`. Use `renderWithQuery` from `../../test/render`, `fakeApi` from `../../test/fakeApi`. Local helper `days(start: string, total: number, done: number[], todayN: number | null): CheckinDay[]` (keep it; FB-4 reuses it). `TODAY` in this repo's tests is `2026-11-26`; a 23-day fixture starting `2026-11-13` has today as cell 14.
## Steps
1. Write the test named as the scenario; run it and see it fail (the component does not exist). Commit: `test(FB-2): checkin grid is read-only`
2. Implement all the Contract; run the test and the type check. Commit: `feat(FB-2): challengeDays API, CheckinGrid component, grid css`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/checkin-grid.test.tsx src/features/community/group.test.tsx src/features/community/photos.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
## Acceptance (QE checks each line)
- [ ] The test `Tapping a past cell checks in nothing` exists with that exact name and passes; `group.test.tsx` and `photos.test.tsx` stay green and unchanged.
- [ ] `npm run typecheck` is green.
- [ ] `CheckinGrid` renders an `ol` named `Ngày check-in` with one `li` per day, each `li` named `Ngày {n}, {dd/mm}: {label}` with the five labels exactly as in the Contract; there is no `button`, `tabindex` or `onClick` in the file.
- [ ] Both `challenges()` return objects, `challengeDays` in both APIs, `fakeApi` and the types match the Contract (diff against it).
- [ ] CSS is exactly the four rules above, placed right after the `.profile-strip i.today` rule; `.commit-progress` rules are still there (FB-4 removes them).
- [ ] No screen shows the grid yet: nothing in the app changes visually (`git diff --stat` shows no `Challenges.tsx`).
## Rules that apply
- Business rules in the database; the client only renders what `challenge_days` returns.
- `docs/ui-spec.md`: read-only cells are not buttons (design D6).
- Add no comments beyond the doc comments in the Contract.
