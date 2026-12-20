# FB-6 · Seed and e2e: consistency challenge for Đông, journeys, layout
Dev: dev-3 · QE: qe-2 · Wave: 3 · Lane: [e2e] (with the trial seed it needs) · Tasks: 6.1, 6.2, 6.3, 6.4 · Depends on: FB-1, FB-2, FB-4
## Goal
Add a running consistency challenge to the trial seed and prove the grid in the browser: journeys and layout screens.
## Scenarios (e2e layer; test names exact in `apps/web/e2e/journeys.spec.ts`; text in `specs/challenges/spec.md`)
All `new`.
- Checked-in days and missed days (e2e, as built: Đông in "Core 30 ngày": cells 1 and 2 both read `không check-in`, because the seed has no Core 30 entry for Đông; Core starts today−2. The spec scenario names "Thử thách 23 ngày" (cells 1-12 `đã check-in`, 13 `không check-in`), which the DB test covers with that data. Open note for the report.)
- Today before check-in and upcoming days (e2e: Đông, "Core 30 ngày": today's cell `hôm nay, chưa check-in`; later cells `chưa tới`)
- Check-in marks today in the grid (Đông in "Core 30 ngày", tap `Check-in hôm nay`, cell 3 becomes `hôm nay, đã check-in`)
- Grid shows only my own days (Đông in "Core 30 ngày": cell 2 `không check-in` although another member checked in that day)
- Grid replaces the progress bar (Đông, "Thử thách 23 ngày": pill `Không thể đạt 96%`, line `12/23 ngày cần đạt · còn 10 ngày`, no element with title `Mốc 96%`)
Verify the cell numbers above against the seed before writing; if the seed's "Core 30 ngày" starts `today−2`, today is cell 3 and cell 1-2 are the earlier days. Do not guess: print the `aria-label`s and copy them.
## Contract (copied from design.md › Seed and Part C)
`apps/web/src/shared/api/local/seed.ts`:
- In the leader block after `futureChallenge`, add `consistencyChallenge` through `create_challenge`: `{ name: 'Chăm chỉ 30 ngày', type: 'consistency', target: 26, start_day: addDays(today, -4), end_day: addDays(today, 25) }` (same call style as the neighbours).
- Return it in the ids object and add `consistencyChallenge: string` to the `seedChallengeProgress` parameter type.
- In `seedChallengeProgress`, add `const steady = ['Phi Le', 'Đông', 'Nhật'];` with membership rows `steady.map((name) => [challenges.consistencyChallenge, ids[name]!, null])` (same shape as the existing membership rows).
- Entries, inserted as the existing rows are (past days cannot go through `log_challenge`): Đông on `addDays(today, -4)` and `addDays(today, -2)` (days 1 and 3); Phi Le on days 1 to 4 (`-4`..`-1`); Nhật on day 1.
- Update the file's first-line comment to mention "Chăm chỉ 30 ngày".

`apps/web/e2e/layout.spec.ts`: two new `SCREENS` rows, each opening a row by `page.getByRole('button', { name: /…/ }).click()`:
- `['Nhóm, challenge cam kết', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Thử thách 23 ngày/ }).click()]]`
- `['Nhóm, challenge chăm chỉ', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Chăm chỉ 30 ngày/ }).click()]]`
(Match the exact tuple shape the neighbouring rows use; read them first.)
## Files
Edit: `apps/web/src/shared/api/local/seed.ts`, `apps/web/e2e/journeys.spec.ts`, `apps/web/e2e/layout.spec.ts` · Touch nothing else.
## Pattern to follow
The `Minimum no longer reachable` test in `apps/web/e2e/journeys.spec.ts` (how it picks Đông, opens Nhóm → Challenge → a row and asserts text); the `SCREENS` rows in `layout.spec.ts`; the neighbouring `futureChallenge` and `seedChallengeProgress` code in `seed.ts`.
## Test setup
`npm run e2e` starts its own servers; run with `--workers=1` (parallel runs time out). Trial mode reseeds on every page load, so a check-in cannot be tested across a reload in e2e (the DB test `Checked-in today survives reload` covers that).
## Steps
1. Create your worktree from `change/challenge-checkin-grid` after wave 2 is merged. Write the journeys and the two layout rows. The journeys on "Core 30 ngày" and "Thử thách 23 ngày" use existing seed data and may already pass; the layout row for "Chăm chỉ 30 ngày" fails until the seed row exists. Run them and note which fail. Commit: `test(FB-6): grid journeys and layout screens`
2. Edit the seed; run until green. Commit: `feat(FB-6): consistency challenge in the trial seed`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`
Also run the seeded unit tests that read the seed if any fail from the new row: `npm test -w @calis/web`. If an existing test now fails because the challenge list gained a row, report it, do not edit that test.
## Reach
Trial `npm start` → member switcher Đông → tab Nhóm → Challenge → "Core 30 ngày" / "Thử thách 23 ngày" / "Chăm chỉ 30 ngày".
## Acceptance (QE checks each line)
- [ ] The five journey tests exist with exact names and pass; both layout rows pass at 360px (no text under 11px, no horizontal scroll).
- [ ] As Đông, "Chăm chỉ 30 ngày": 30 cells, cells 1 and 3 `đã check-in`, cell 2 `không check-in`, cell 5 `hôm nay, chưa check-in`, cell 6 `chưa tới`; line `2/26 ngày`; no pill. (Full consistency tests exist in FB-5; here this is a manual look.)
- [ ] As Phi Le: line `4/26 ngày`; as Leo: no grid (not joined), `Tham gia challenge` shown.
- [ ] The Tôi tile for Đông still headlines "Core 30 ngày" (not the new challenge); Leo's Tôi tile is unchanged.
- [ ] Screenshots at 320, 360, 768px, light and dark, of the two new screens are opened and checked: grid wraps in 3 rows of 10, today outlined, no overlap (paths in the QE report).
- [ ] Only the three files in Files changed.
## Rules that apply
- Trial state is in memory and reseeded on load: no seed version rule in the app.
- Spec scenarios that name Leo stay with Leo in component and DB tests; the seed only gives Đông the new row (design D8).
