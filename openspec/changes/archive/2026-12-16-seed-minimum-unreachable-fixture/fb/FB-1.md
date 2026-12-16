# FB-1 · Trial seed: "Thử thách 23 ngày" and its e2e test
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] + [e2e] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none

## Goal
Add the commit challenge "Thử thách 23 ngày" to the app's trial seed so Đông sees the pill "Không thể đạt 96%", and prove it with an e2e test.

## Scenario / test name (exact)
- Minimum no longer reachable (specs/challenges/spec.md, Requirement: Commitment progress). Trial-screen layer; the database layer already exists in `supabase/tests/challenges-notifications.test.ts` and is not touched.

## Contract (verbatim from design.md)
Let `T` = `today` as `seed.ts` already computes it.

| Field | Value |
|---|---|
| name | `Thử thách 23 ngày` |
| type | `commit` |
| min_rate | `0.96` |
| start_day | `T − 13` (`addDays(today, -13)`) |
| end_day | `T + 9` (`addDays(today, 9)`) |
| penalty | `Bao nước cả nhóm một buổi` (stakeholder confirmed 2026-12-16) |
| lesson_id, exercise_id, target, team_target, description, reward | not set |
| members | Đông only, baseline `null` |
| entries | Đông, value `1`, 12 days `T − 13` … `T − 2` (not `T − 1`, not `T`) |

Expected `commit_progress` for Đông on `T`: `total 23, need 23, done 12, days_left 10, possible false`.

Exact test (insert as is):
```ts
test('Minimum no longer reachable', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Thử thách 23 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Thử thách 23 ngày' });
  await expect(card.getByText('Không thể đạt 96%', { exact: true })).toBeVisible();
  await expect(card).toContainText('12/23 ngày cần đạt · còn 10 ngày');
  await expect(card).toContainText('Không còn đủ ngày để đạt mức tối thiểu.');
});
```

## Files
Create: none · Edit: `apps/web/src/shared/api/local/seed.ts`, `apps/web/e2e/journeys.spec.ts` · Touch nothing else.

Line numbers below were checked against `git show HEAD:<path>` on 2026-12-16.

### `apps/web/e2e/journeys.spec.ts`
Insert the test above after line 145 (the `});` that closes `challenge: join Core 30 ngày with a before photo, then check in`), before the `album photo is resized…` test on line 147. (design.md said "after line 149"; line 149 is inside the album test, line 145 is the correct boundary.) Leave the `// spec:` header (line 2) as it is; it already lists `challenges`.

### `apps/web/src/shared/api/local/seed.ts`
1. Lines 1-2 (header comment): append `, and "Thử thách 23 ngày", where Đông can no longer reach the minimum` before the final period of line 2.
2. After line 111 (end of the `coreChallenge` call, `})]);`), add:
   ```ts
   // Đông has 12 of the 23 days and 10 days remain, so 96% is out of reach (challenges: "Minimum no longer reachable").
   const minimumChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
     name: 'Thử thách 23 ngày', type: 'commit', min_rate: 0.96, penalty: 'Bao nước cả nhóm một buổi',
     start_day: addDays(today, -13), end_day: addDays(today, 9),
   })]);
   ```
3. Lines 128-129 (the `return { coreChallenge: ..., endedChallenge: ... }`): add `minimumChallenge: minimumChallenge.id`.
4. Line 160 (the `challenges` parameter type of `seedChallengeProgress`): add `minimumChallenge: string;`.
5. Lines 169-175 (`membershipRows`): add `...[[challenges.minimumChallenge, ids['Đông']!, null]],` right after the `core` line (170). Keep the existing array style: one spread per line.
6. After `coreEntries` (lines 178-181) add:
   ```ts
   const minimumEntries = Array.from({ length: 12 }, (_, i) => [challenges.minimumChallenge, ids['Đông']!, addDays(today, -13 + i), 1]);
   ```
   and add `...minimumEntries` to the array passed to `insertRows(db, 'challenge_entries', ...)` (lines 192-193).

`seedFeed` (line 310) takes `{ totalChallenge: string }`; do not change it.

## Pattern to follow
- Seed: the `coreChallenge` call (seed.ts 107-111) and `coreEntries` (178-181).
- Test: `challenge: join Core 30 ngày…` (journeys.spec.ts 129-145): same `openAs(page, name, 'group')` and tab/button/article locators.

## Steps
1. Write the test only; run it and see it fail (no such challenge). Commit: `test(FB-1): Minimum no longer reachable`
2. Apply the six seed edits; run the test until green; run the type check. Commit: `feat(FB-1): seed Thử thách 23 ngày`

## Commands
```bash
export PATH=/usr/local/bin:$PATH
npm ci --prefer-offline --no-audit
npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts -g "Minimum no longer reachable"
npm run typecheck
```
Also run the whole `journeys.spec.ts` once (`npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts`) to prove the new row did not break an existing locator. Do not run the full suites; the TL does that at integration.

## Reach
Open `/?as=Đông#group` → tab Challenge → button "Thử thách 23 ngày".

## Acceptance (QE checks each line)
- [ ] `journeys.spec.ts` has a test named exactly `Minimum no longer reachable`; its commit comes before the `feat` commit and it failed before the seed change.
- [ ] As Đông, the detail article "Thử thách 23 ngày" shows the pill `Không thể đạt 96%` with class `pill warn`.
- [ ] The article shows `12/23 ngày cần đạt · còn 10 ngày`, the rules line `Tập ít nhất 96% số ngày (23/23 ngày)`, the penalty row `Dưới 96%` → `Bao nước cả nhóm một buổi`, and the warning `Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: Bao nước cả nhóm một buổi`.
- [ ] List order of running challenges: Core 30 ngày, Thử thách 23 ngày, then the month's Push-up and Treo xà lâu hơn.
- [ ] The list row reads `1/10 tham gia · cần ≥ 96% số ngày` and badge `Còn 9 ngày`.
- [ ] Every other `journeys.spec.ts` test still passes.
- [ ] Only `seed.ts` and `journeys.spec.ts` changed (`git diff --stat`). No `.skip`/`.only`, no debug output, no changed assertion.

## Out of scope
- Any SQL, migration, RLS, API method or UI component change; any existing seeded row, member, entry, session or feed story; the ranking vs progress rate difference.
- Prototype and demo (FB-2). The `// spec:` header. Seed `ver` (the app seed has none).
- Expected side effects that are not defects: the Challenge list has one more row; Đông's profile tile label goes `Challenge · 4` → `Challenge · 5`.

## Rules that apply
- Business rules stay in the database; the seed only inserts sample rows, as `seedChallengeProgress` already does.
- Test name = scenario name. The challenge is created through `create_challenge` as the leader, like the five existing ones.
- Interface text is Vietnamese; code and comments English.

## Lessons block (request)
In your final report, end with `Lessons:` with up to 3 lines from this job only: a Problem (symptom, cause, prevention), a Decision (options, why) or a Learned point (file or command it came from). Write `none` if nothing happened.
