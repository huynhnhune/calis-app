# FB-6 · Challenge list and page for a cancelled challenge
Dev: dev-3 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 6.1–6.4 · Depends on: FB-2
## Goal
Show a cancelled challenge in the list and on its page as the design says, and hide what a cancelled challenge no longer allows.
## Scenarios (test names, exact)
- **Cancelled challenge page has no actions** (specs/challenges/spec.md) · new
  - **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Đông had joined it
  - **WHEN** Đông, the vice lead, opens it
  - **THEN** none of `Check-in hôm nay`, `Rời challenge`, `Sửa challenge`, `Xóa challenge` or `Hủy challenge` is shown
- **Member who had not joined cannot join a cancelled challenge** (specs/challenges/spec.md) · new
  - **GIVEN** "Core 30 ngày" was cancelled and Becky had not joined it
  - **WHEN** Becky opens it
  - **THEN** no join section is shown, and a join sent to the database is refused with `Challenge đã hủy nên không thay đổi được nữa.`
- **Participant page of a cancelled commit challenge** (specs/challenges/spec.md) · new
  - **GIVEN** Đông had 12 of 23 days in "Thử thách 23 ngày", whose minimum could no longer be reached, and it was cancelled
  - **WHEN** Đông opens it
  - **THEN** the status pill reads `Đã hủy`, the line reads `12/23 ngày cần đạt · còn 0 ngày`, `Dữ liệu được giữ lại, không ai bị phạt.` is shown, and no text contains `Không thể đạt`, `Chưa đạt` or `Hình phạt`
- **Participant who had reached the minimum before the cancel** (specs/challenges/spec.md) · new
  - **GIVEN** Nhật had reached the minimum of a commit challenge before it was cancelled
  - **WHEN** Nhật opens it
  - **THEN** the status pill reads `Đã hủy` and `Đã đạt yêu cầu` is not shown
- **Non-participant page of a cancelled challenge** (specs/challenges/spec.md) · new
  - **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Leo had not joined it
  - **WHEN** Leo opens it
  - **THEN** `Đã hủy` is shown beside the type, with `Dữ liệu được giữ lại, không ai bị phạt.`
- **Commitment photos stay visible to the leader** (specs/challenges/spec.md) · new
  - **GIVEN** Leo joined a commit challenge with a before photo and it was cancelled
  - **WHEN** Phi Le opens it
  - **THEN** `Ảnh cam kết của thành viên` still shows Leo's before photo
- **New app shows no penalty for a cancelled challenge** (specs/challenges/spec.md) · new
  - **GIVEN** "Thử thách 23 ngày" was cancelled while Đông's minimum could no longer be reached, and its original end day has passed
  - **WHEN** Đông opens it in the web app
  - **THEN** no text contains `Hình phạt`, `Chưa đạt` or `Không thể đạt`
- **Check-in after the cancel is refused** (specs/challenges/spec.md) · new
  - **GIVEN** Nhật has "Core 30 ngày" open with `Check-in hôm nay`, and Phi Le cancels it
  - **WHEN** Nhật taps `Check-in hôm nay`
  - **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown and today is not counted
- **Open page of a deleted challenge shows the list** (specs/challenges/spec.md) · already holds
  - **GIVEN** Leo has the upcoming seeded challenge "… – Không bỏ buổi" open and Phi Le deletes it
  - **WHEN** Leo's challenge list reloads
  - **THEN** Leo sees the challenge list without "… – Không bỏ buổi"

Notes:
- "Open page of a deleted challenge shows the list": the code already shows the list when the open id is not in the cached list (`current` is undefined), so this test is green before the feat; keep it as a guard.
- "Member who had not joined cannot join a cancelled challenge" (UI half): no `Tham gia challenge` and no photo picker; its database half is in FB-9.
- "Cancelled challenge page has no actions": none of `Check-in hôm nay`, `Rời challenge`, `Sửa challenge`, `Xóa challenge`, `Hủy challenge` (the controls are mounted later in FB-11; the test renders `<Challenges open={id} …/>`, so it is true now and stays true).
- "Check-in after the cancel is refused": render the page as Nhật-like participant of a running **not yet cancelled** challenge, make `api.logChallenge` reject with `new Error('this challenge was cancelled and is not running')`, tap `Check-in hôm nay`, expect `Challenge đã hủy nên không thay đổi được nữa.` in an alert.
- The list: add also (extra tests, titles exact) `Cancelled challenge sits in the ended fold with the pill Đã hủy` (list with one running, one ended, one cancelled: fold text `Đã kết thúc (2)`, the cancelled row shows `Đã hủy`, no progress bar) and `Cancelled challenge past its end day keeps Đã hủy`.
## Contract (copied from design.md, only what this FB needs)
**Cancelled challenge (FB-6, `Challenges.tsx`):**
- **List:**
  - `statusOf` becomes `challengeStatus`, so a cancelled challenge folds into `Đã kết thúc (n)`.
  - Its row's pill is `<StatusBadge className="pill">Đã hủy</StatusBadge>` in place of `Còn n ngày` or `Đã kết thúc`.
  - No progress bar.
- **Page:**
  - `cancelled = isCancelled(c)`; `running` = in range and not cancelled; `ended` = `today > endDay` and not cancelled.
  - The header pill `challenge-kind` loses the `good` class when cancelled.
  - `<span className="pill">Đã hủy</span>` goes beside it, unless the viewer is a commit participant with progress (then the status pill reads `Đã hủy`).
  - The first line of the article is `<p className="small muted">Dữ liệu được giữ lại, không ai bị phạt.</p>`.
- **Commit participant:**
  - The status pill is `Đã hủy` (never `Đã đạt yêu cầu`, `Đang thực hiện` or `Không thể đạt…`).
  - The line reads `${p.done}/${p.need} ngày cần đạt · còn 0 ngày`; `daysLeft` is 0 from the database.
  - The two result lines (`Challenges.tsx:146-147`) are not rendered.
- **Hidden when cancelled:** the join section, `Check-in hôm nay`, `Ghi`, `Rời challenge` and the after-photo picker.
- **Still shown:** the grid, the ranking, `Ảnh cam kết của thành viên` and the team progress.

`apps/web/src/features/community/challengeState.ts` (FB-2):

```ts
export type ChallengeStatus = 'soon' | 'live' | 'done';
/** Cancelled counts as done (the `Đã kết thúc` fold), before the dates. */
export function challengeStatus(c: Pick<Challenge, 'startDay' | 'endDay' | 'cancelledOn'>, today: string): ChallengeStatus;
export const isCancelled = (c: Pick<Challenge, 'cancelledOn'>): boolean => Boolean(c.cancelledOn);
export type EditMode = 'upcoming' | 'running';
/** What the leader or vice lead may do now; members get none (the caller checks `leads`). */
export function leadActions(c: Pick<Challenge, 'startDay' | 'endDay' | 'cancelledOn'>, today: string):
  { edit: EditMode | null; canDelete: boolean; canCancel: boolean };
```

`leadActions` returns:
- cancelled or ended: `{ edit: null, canDelete: false, canCancel: false }`;
- `today < startDay`: `{ edit: 'upcoming', canDelete: true, canCancel: false }`;
- otherwise: `{ edit: 'running', canDelete: false, canCancel: true }`.
Added by the TL after the first review (decision from the approved spec, built in commits `421893d` test and `b476825` feat): on a cancelled commit challenge the `Dưới N%` penalty rule block is hidden (`Yêu cầu` stays), so no penalty text shows. Merged with it.
Known leftover: `Challenges.tsx` shows `còn {cancelled ? 0 : p.daysLeft} ngày`; the database already returns 0, so the override hides the database value. FB-11 removes it (see FB-11).
## Files
Edit: `apps/web/src/features/community/Challenges.tsx` · Create: `apps/web/src/features/community/challenge-cancelled.test.tsx` · Touch nothing else. Do NOT mount `ChallengeLeadControls` (FB-11 does) and do not touch the create form `ChallengeForm`.
Use `challengeStatus` and `isCancelled` from `./challengeState` (FB-2); delete the local `statusOf`.
## Pattern to follow
`apps/web/src/features/community/checkin-grid.test.tsx` (mock, `core()` / `thu23()` fixtures, `progress` objects, `open('Challenge')` and `openChallenge()` through `GroupScreen`, `days()` helper for `challengeDays`).
## Test setup
- Mock `../../shared/api` as in `checkin-grid.test.tsx` (`h.api`, `fakeApi`). Render `<Challenges open={id} onOpen={vi.fn()} />` and `<Challenges open={null} onOpen={vi.fn()} />` with `renderWithQuery`.
- `api` methods read: `me`, `today`, `challenges`, `roster`, `challengeRanking`, `challengeDays`, `lessons`, `challengeParticipantPhotos`, `photoUrl`, `exercises`. Users: `fakeApi(phi)` for the leader, `fakeApi(dong)`, `fakeApi()` (Leo).
- A cancelled fixture: `core({ id: 'core', cancelledOn: '2026-11-23', startDay: '2026-11-20', endDay: '2026-12-19', joined: true, progress: { total: 30, need: 23, done: 2, daysLeft: 0, possible: true, passed: false, penalised: false } })`; the database (not the client) sends `daysLeft: 0` and `penalised: false`.
- `photoUrl` is called by `PhotoImg`; `fakeApi` already returns a URL.
- Header: `// spec: challenges (Cancelled challenge is frozen, Cancelled challenge in the list and on its page, Cancelled challenge keeps its data, New apps never show a penalty for a cancelled challenge, Cancelling while others act, Saving after the challenge changed) — change edit-challenge`.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-6 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `challenge-cancelled.test.tsx` with the tests named above. Run it: the new ones fail. Commit: `test(FB-6): cancelled challenge page and list`
2. Edit `Challenges.tsx` per the Contract (list: `challengeStatus`, pill `Đã hủy`, no progress bar; page: `cancelled`, `running`/`ended` exclude cancelled, header pill loses `good`, extra pill `Đã hủy` unless the status pill already says it, the line `Dữ liệu được giữ lại, không ai bị phạt.` first in the article, commit participant pill `Đã hủy` and line `${p.done}/${p.need} ngày cần đạt · còn 0 ngày`, no result lines, hide join section, `Check-in hôm nay`, `Ghi`, `Rời challenge` and the after-photo picker; keep grid, ranking, commitment photos, team progress). Run the test file, then `checkin-grid.test.tsx`, `photos.test.tsx` and `group.test.tsx` once each (they render this file), then `npm run typecheck`. Commit: `feat(FB-6): show a cancelled challenge`
## Commands
Test: `npm test -w @calis/web -- src/features/community/challenge-cancelled.test.tsx` · Regression, one command: `npm test -w @calis/web -- src/features/community/checkin-grid.test.tsx src/features/community/photos.test.tsx src/features/community/group.test.tsx` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] `challenge-cancelled.test.tsx` has the 9 owned scenarios and the 2 extra tests, titled exactly; all pass, and the regression files still pass (a timeout: rerun alone).
- [ ] For a cancelled commit participant the page shows `Đã hủy` exactly once as the status pill, never `Đã đạt yêu cầu`, `Đang thực hiện`, `Không thể đạt`, `Chưa đạt`, `Hình phạt`; the line reads `12/23 ngày cần đạt · còn 0 ngày` for 12 of 23.
- [ ] For a non-participant: `Đã hủy` beside the type pill and `Dữ liệu được giữ lại, không ai bị phạt.`; no join section.
- [ ] A non-cancelled challenge renders exactly as before (the regression tests prove it).
- [ ] Browser look is checked in FB-11 and at integration (no new CSS: classes `pill`, `small muted` only).
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only `Challenges.tsx` and the created test; `npm run typecheck` is green.
## Rules that apply
- No business rule in the client: the page shows what the database returned (`daysLeft` 0, `penalised` false); the client only hides actions and swaps the pill.
- Cancelled folds into `Đã kết thúc (n)` before the dates are looked at.
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
