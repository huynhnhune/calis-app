# Design: seed-minimum-unreachable-fixture

Trial sample data only. No migration, SQL function, RLS policy, API method or UI component changes. No spec delta (`skip_specs: true`). BR approved by the stakeholder in chat on 2026-12-16 (option b).

## Context

The scenario "Minimum no longer reachable" (`openspec/specs/challenges/spec.md`, lines 25-28) is covered at the database layer by `supabase/tests/challenges-notifications.test.ts` line 48 (a 30-day challenge at 75%, so 23 days are needed). The trial seed has no commit challenge whose minimum is out of reach, so nobody can see the red pill on the challenge page, and no e2e test can check it with the scenario's numbers (12 of 23 days, 10 days left).

Facts read from the code on 2026-12-16 (line numbers on `origin/main` at `3c022bf`):

- `supabase/migrations/20261128000700_challenges.sql`
  - line 15: `min_rate numeric check (min_rate is null or (min_rate > 0 and min_rate <= 1))`, so 0.96 is valid; line 23: a commit challenge needs a `min_rate`.
  - lines 53-65 `create_challenge(p jsonb)`: leader only (`require_leader()`), stores `min_rate` as given for `commit`. No trigger or feed event on insert (no other migration redefines it or adds a trigger on `challenges`/`challenge_entries`).
  - lines 129-147 `commit_progress(p_id, p_user)`: `total = end - start + 1`, `need = ceil(min_rate * total)`, `done` = entries in the period, `days_left = end - today + 1` (minus 1 if today is checked in), `possible = done + days_left >= need`.
- `apps/web/src/shared/api/local/localApi.ts` lines 157-178: `challenges()` orders by `start_day desc` and calls `commit_progress` for every joined commit challenge, as the signed-in trial member (`?as=<name>`, line 17).
- `apps/web/src/shared/api/local/localDb.ts`: PGlite is in memory (no `dataDir`) and `seed()` runs on every page load. **The app's trial seed has no version number**; nothing to bump.
- `apps/web/src/features/community/Challenges.tsx`
  - line 104: `minimum = Math.round((c.minRate ?? 0) * 100)`.
  - line 127: rules line `Tập ít nhất <b>{minimum}% số ngày</b> ({Math.ceil(totalDays * minimum / 100)}/{totalDays} ngày)`.
  - line 128: the penalty row only when `c.penalty` is set.
  - line 134: the pill `{p.passed ? 'Đã đạt yêu cầu' : p.possible ? 'Đang thực hiện' : `Không thể đạt ${minimum}%`}` with class `warn` when not possible.
  - line 137: `<b>{p.done}/{p.need} ngày</b> cần đạt · còn {p.daysLeft} ngày`.
  - line 139: `Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: {c.penalty}` when not possible and not ended.
- `prototype/index.html`
  - lines 795-813: the `challenges` array inside `seed()`; `c-core` (commit) is lines 796-800. A commit challenge's member progress is `{v, days:[iso...], before:'sample', last}`.
  - lines 941-945 `commitInfo`: same arithmetic as `commit_progress`.
  - line 1363: the same pill text `'Không thể đạt '+pct+'%'`; line 1366 prints `esc(c.penalty)` (would print "undefined" without a penalty).
  - line 854: `return{ver:11,...}`; line 860: `s.ver===11` check. **Prototype seed ver is 11.**

## Goals / Non-Goals

**Goals:**
- One new commit challenge in the app trial seed and in the prototype seed, with the numbers below, so Đông sees "Không thể đạt 96%".
- One e2e test named exactly "Minimum no longer reachable".

**Non-Goals:**
- Any change to an existing seeded row, a rule, a component, or the ranking/progress rate difference (existing behaviour).

## Decisions

1. **Insert membership and entries directly, as the seed already does.** `seedChallengeProgress` (seed.ts lines 157-194) writes `challenge_members` and `challenge_entries` with `insertRows`. The user path cannot make this state: `join_challenge` needs a before photo, and `log_challenge` only writes today's entry. Rejected: calling `join_challenge` + `log_challenge` (impossible for past days); changing `app_today()` during the seed (touches every other row). The challenge itself is created through `create_challenge` as the leader, like the five existing ones.
2. **Penalty text "Bao nước cả nhóm một buổi"** (the app seed's existing Core 30 ngày text, seed.ts line 108). The BR did not name a penalty. Without one the app prints a dangling "Hình phạt: " (Challenges.tsx line 139) and the prototype prints "Hình phạt: undefined." (line 1366), which QE would rightly flag. This reuses existing copy and changes none of the BR's numbers. If the stakeholder declines, drop the `penalty` field in both seeds; the test below does not assert the penalty.
3. **No lesson, no description, no reward.** Keeps the fixture minimal; the app hides the lesson panel and the prototype shows "Chưa chọn bài tập.".
4. **Prototype placement right after `c-core`.** The app lists by `start_day desc` (Core 30 ngày at today − 2, then this one at today − 13, then the push-up and dead-hang ones at today − 15). The prototype lists in array order, so index 1 gives the same order, and the prototype profile tile (`bento`, line 1534, first non-ended challenge of the member) stays on `c-core` for Đông.
5. **Prototype seed version 11 → 12.** Sample data changes (CLAUDE.md, Prototype step 1); a stored state with `ver:11` must be rebuilt.

## Contract

### Data (trial seed only; no schema change)

Let `T` = `app_today()` (Asia/Ho_Chi_Minh), as the seed already computes (seed.ts line 49).

| Field | Value |
|---|---|
| name | `Thử thách 23 ngày` |
| type | `commit` |
| min_rate | `0.96` |
| start_day | `T − 13` |
| end_day | `T + 9` (23 days inclusive) |
| penalty | `Bao nước cả nhóm một buổi` (Decision 2) |
| lesson_id, exercise_id, target, team_target, description, reward | not set (null) |
| members | Đông only, `baseline` null, no before/after photo |
| entries | Đông, value `1`, on the 12 days `T − 13`, `T − 12`, …, `T − 2` (not `T − 1`, not `T`) |

Expected `commit_progress(<this challenge>, <Đông>)` on day `T` before Đông checks in: `total 23, need 23 (ceil 22.08), done 12, days_left 10, possible false, passed false, penalised false`. If Đông checks in today: `done 13, days_left 9`, still `possible false`.

### Exact edits: app seed (`apps/web/src/shared/api/local/seed.ts`)

1. Lines 1-2 (header comment): append `, and "Thử thách 23 ngày", where Đông can no longer reach the minimum` before the final period. (Comment only.)
2. After line 111 (end of the `coreChallenge` call), add:
   ```ts
   // Đông has 12 of the 23 days and 10 days remain, so 96% is out of reach (challenges: "Minimum no longer reachable").
   const minimumChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
     name: 'Thử thách 23 ngày', type: 'commit', min_rate: 0.96, penalty: 'Bao nước cả nhóm một buổi',
     start_day: addDays(today, -13), end_day: addDays(today, 9),
   })]);
   ```
3. Lines 128-129 (the returned object): add `minimumChallenge: minimumChallenge.id`.
4. Line 160 (the `challenges` parameter type of `seedChallengeProgress`): add `minimumChallenge: string;`.
5. Lines 169-175 (`membershipRows`): add `[challenges.minimumChallenge, ids['Đông']!, null],` after the `core` line.
6. Lines 178-193 (entries): add
   ```ts
   const minimumEntries = Array.from({ length: 12 }, (_, i) => [challenges.minimumChallenge, ids['Đông']!, addDays(today, -13 + i), 1]);
   ```
   and include `...minimumEntries` in the `insertRows(db, 'challenge_entries', ...)` array at lines 192-193.

`seedFeed` (line 310) takes `{ totalChallenge: string }`; the wider object still type-checks. Nothing else in the file changes.

### Exact edits: prototype (`prototype/index.html`)

1. After line 800 (end of the `c-core` object, before the `c1` object at line 801), insert:
   ```js
       {id:'c-min',name:'Thử thách 23 ngày',type:'commit',ex:null,start:off(-13),end:off(9),target:0,team:0,by:'phi',minRate:.96,lesson:null,
        penalty:'Bao nước cả nhóm một buổi',
        participants:['dong'],progress:{dong:{v:12,days:Array.from({length:12},(_,j)=>off(-13+j)),before:'sample',last:off(-2)}},prevRank:{}},
   ```
2. Line 854: `ver:11` → `ver:12`.
3. Line 860: `s.ver===11` → `s.ver===12`.
4. Regenerate: `python3 scripts/build_demo.py` (updates `demo/index.html`) and `npm run build -w @calis/chakra-prototype` (`prototype/chakra/dist`, not tracked).

### Client API, RLS, RPC

Unchanged. The fixture is read through the existing `api.challenges()` → `commit_progress` and `challenge_ranking`.

### UI states (Nhóm → Challenge), what each viewer sees

Signed in as **Đông**, detail page of "Thử thách 23 ngày" (`article` named `Thử thách 23 ngày`):
- Pill (class `pill warn`): **`Không thể đạt 96%`** (the assertion).
- Rules: `Tập ít nhất 96% số ngày (23/23 ngày)`; penalty row `Dưới 96%` → `Bao nước cả nhóm một buổi`.
- Progress line: `12/23 ngày cần đạt · còn 10 ngày`.
- Warning: `Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: Bao nước cả nhóm một buổi`.
- Check-in button present (running and joined); checking in keeps the pill (13 + 9 < 23).

List row (any viewer): `Thử thách 23 ngày`, badge `Còn 9 ngày` (list counts `end − today`; detail counts today too, existing behaviour), `1/10 tham gia · cần ≥ 96% số ngày`, plus `· bạn hạng 1` and a progress bar for Đông. Order of running rows: Core 30 ngày, Thử thách 23 ngày, Tháng N – 7.000 Push-up / Treo xà lâu hơn.

Loading, empty, error, disabled and unsaved-input states: unchanged (no component change).

Prototype as Đông: same pill text; its own line reads `12/23 ngày · cần 23 ngày · còn 10 ngày · tỉ lệ hiện tại 92%` (prototype wording, unchanged code).

## Module map

Two independent parts, disjoint files, one wave.

| FB | Lane | Files (only these) | Imitate |
|---|---|---|---|
| FB-1 | [ui] + [e2e] | `apps/web/src/shared/api/local/seed.ts` (lines above), `apps/web/e2e/journeys.spec.ts` (new test after line 149) | the `coreChallenge` call (seed.ts 107-111) and `coreEntries` (178-181); the test `challenge: join Core 30 ngày…` (journeys.spec.ts 129-149) |
| FB-2 | [proto] | `prototype/index.html` (after line 800; lines 854, 860), `demo/index.html` (generated) | the `c-core` object (index.html 796-800) |

## Test strategy

| Scenario | Layer | Where | Command |
|---|---|---|---|
| Minimum no longer reachable (rule) | database | already `supabase/tests/challenges-notifications.test.ts` line 48; unchanged | `npm test -w @calis/db -- tests/challenges-notifications.test.ts` |
| Minimum no longer reachable (trial screen) | e2e | new test in `apps/web/e2e/journeys.spec.ts` (its `// spec:` header already lists challenges) | `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts` |

FB-1 commits the test first (it fails: no such challenge), then the seed (it passes). The test, exactly:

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

No component test (fake API, no seed). Integration: `npm run check`, full e2e, then `npm run visual:compare -w @calis/web -- --workers=1` (the `group-challenges` screenshot gains one row in both app and Chakra build; informational).

## Risks / Trade-offs

- **Counts that change (inherent in the approved data, not other rows):** the Challenge list has one more running row for everyone; Đông's profile tile label goes from `Challenge · 4` to `Challenge · 5` (ProfileScreen.tsx line 138; the headline stays on the next-month challenge, `joined[0]`). Prototype: Đông's "Challenge của bạn" list (line 1524) gains a row. No existing e2e or unit assertion reads these numbers (checked `apps/web/e2e/*.ts`, `group.test.tsx` uses the fake API).
- **Unchanged counts:** no feed event (no trigger, entries inserted directly), no roster, session, workout or history change; Đông's "Top 3" badge was already earned (rank 3 in the push-up challenge).
- **Name collisions:** existing locators `/Core 30 ngày/`, `/Treo xà lâu hơn/`, `/7\.000 Push-up/`, `/Squat 3\.000/` and `getByText('23', { exact: true })` on Leo's profile do not match the new row.
- **Ranking percent differs from progress rate** (86% in `challenge_ranking`, 12/14; 92% in the prototype, 12/13): existing behaviour, out of scope.
- **Rollback:** revert the two FB commits; no stored data (app trial is in memory; prototype `ver` returns to 11 and rebuilds).
