# Design: challenge-checkin-grid

## Context

See `proposal.md` (Why, What Changes) and `specs/challenges/spec.md` (6 requirements, 30 scenarios). Decisions: `knowledge/decisions/challenge-checkin-grid.md` (stable).

What exists and is reused:
- `challenge_entries (challenge_id, user_id, day, value)`, one row per member and day; `log_challenge` writes only `app_today()` while the challenge runs and only for an active member (`left_at is null`) (`supabase/migrations/20261128001700_prototype_workflows.sql`, `log_challenge`). For commit and consistency the value is always 1.
- `commit_progress(p_id, p_user)` counts `done` as the member's entries between `start_day` and `end_day` (`20261128000700_challenges.sql`, `commit_progress`).
- `challenge_ranking(p_id)` returns, for a consistency challenge, `value` = the member's entry count (all days, so earlier check-ins survive leaving and rejoining).
- `challenges.target numeric` exists; `create_challenge(p jsonb)` stores `p->>'target'` for every type but checks nothing for consistency. It is defined only in `20261128000700_challenges.sql`.
- `leave_challenge` refuses commit challenges, so only consistency challenges can be left and rejoined; `join_challenge` clears `left_at` on rejoin.
- `app_today()` is `Asia/Ho_Chi_Minh`; tests pin it with `app.today` (`20261128000100_membership.sql`).
- The client loads only today's entries (`supabaseApi.ts`, `challenges()`; `local/localApi.ts`, `challenges()`). Trial mode runs every migration in an in-memory PGlite that is reseeded on each page load (`local/localDb.ts`).
- Look to match: the Tôi week strip, `.profile-strip i.done { background: var(--flame) }` and `.profile-strip i.today { outline: 2px solid var(--flame); outline-offset: 1px }` (`apps/web/src/shared/styles/app.css`, rules starting `.profile-strip`).

## Goals / Non-Goals

**Goals**
- One SQL function decides every cell's state, so the grid and `commit_progress.done` / `challenge_ranking.value` never disagree.
- The database refuses a new consistency challenge without a whole-number target above 0.
- The fake API, Supabase API and trial API expose the same one method.

**Non-Goals**
- No new table, column or constraint; no change to `commit_progress`, `challenge_ranking`, `log_challenge` or RLS.
- No grid in `ChallengeRow` (its small bar stays) or on the Tôi tile.
- No backfill of targets on old consistency challenges.

## Decisions

### D1. Day states come from a new SQL function `challenge_days`
Rejected: reading `challenge_entries` from the client and computing states in TypeScript. That puts "today", "missed" and the day range in the client (against "business rules live in the database") and the client clock could disagree with `app_today()`.
Rejected: adding the day list to `commit_progress`. It would change a function the ranking and the Tôi tile already rely on, and it does not serve consistency challenges.

### D2. Grid query is separate from `challenges()`
`challenges()` already makes one or two RPCs per challenge for the list. Loading 30+ rows for every challenge to show one card is waste. The card loads the days only when it is open, joined, and of type commit or consistency. Its query key `['challenges', id, 'days']` starts with `['challenges']`, so the existing `invalidateQueries({ queryKey: ['challenges'] })` after join, leave and check-in refreshes it with no new wiring.

### D3. The consistency count comes from `challenge_ranking`
The consistency line needs "x". Both APIs already call `challenge_ranking` for a joined member. Its `value` is the entry count (the rule lives in SQL). It is exposed as `Challenge.myCheckins`, so the line still shows when the grid fails to load. Rejected: counting `done` cells on the client (no line on load failure; a second copy of the rule).

### D4. Target check inside `create_challenge`, not a table constraint
`create_challenge` is the only way to insert a challenge (no insert policy on `challenges`). A `CHECK` constraint would fail on production rows that already have a null target, and `NOT VALID` would still apply on any future update. Rejected for that reason. The check uses the existing `target` column.

### D5. Old consistency challenge without a target: `{x} ngày đã check-in`, confirmed
The SA confirms the PO's default. It states the one fact the data has, invents no goal, and reads as a sentence. Rejected: `{x}/{N} ngày` with N = the challenge's day count. That would show a goal the leader never set. In production every consistency challenge created so far has a null target, because the form sends a target only for `total` (`ChallengeForm`, `target: f.type === 'total' && ...`). So this branch is what members will see on challenges created before this change.

### D6. Read-only cells are list items, not buttons, and are exempt from the 44px rule
Rejected: 44px cells. At 320px the card's inner width is about 256px. Seven 44px cells plus gaps need 332px, so 44px cells only fit in rows of five, and a 30-day challenge would become six rows. The 44px rule protects tapping, and these cells cannot be tapped.
- Markup: `<ol class="checkin-grid" aria-label="Ngày check-in">` with one `<li aria-label="Ngày {n}, {dd/mm}: {state}">{n}</li>` per day. No `button`, `tabindex` or click handler.
- Layout: 10 columns (30 days = 3 rows, as in the screenshot), square cells, gap 4px; about 22px at 320px and 38px at the 480px app width.
- `docs/ui-spec.md` changes at close (TL, docs lane), mirrored in `knowledge/decisions/ui-spec.md` if that file carries the same table:
  - Table row `Small button ..., list rows, day cells | 44px` becomes `Small button ..., list rows, day cells you tap | 44px`.
  - New bullet under "Everything tappable is at least 44px tall…": `Read-only cells that cannot be tapped, such as the challenge check-in grid, are exempt from the 44px minimum: they are at least 22px square, keep the 11px text floor, and are never buttons.`

### D7. Look: the Tôi strip's done/today style
A checked day is filled with `--flame` and shows its number in `--on-flame`. Today is outlined in `--flame` (2px, offset 1px), checked or not. A missed day is neutral: `--surface-2` with the number in `--fg`. An upcoming day is quieter: transparent with a 1px `--line` border and the number in `--muted`. No orange for missed (stakeholder default), no ✓, no green.

### D8. Seed gains a running consistency challenge for Đông, not for Leo
The trial seed has no running consistency challenge, so the consistency card has never been seen at 320px or by the stakeholder in trial. Đông is the participant because the Tôi tile shows the member's newest joined challenge (`ProfileScreen.tsx`, `joined[0]`, list ordered by `start_day desc`). Leo, the Tôi screen's default member, would get a new tile headline and a visual-parity change on Tôi. Đông's newest stays "Core 30 ngày" (start today−2 is newer than today−4). The spec scenarios that name Leo stay with Leo in component tests (fake API) and database tests (fixtures).

## Contract

### Database (new migration `supabase/migrations/20261128002200_challenge_checkin_grid.sql`)

Header line: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-checkin-grid: check-in day grid, consistency target.`

**1. `public.challenge_days(p_id uuid)`**
- Returns `table (n int, day date, state text)`, one row per day from `start_day` to `end_day`, ordered by `day`; `n` runs 1..N.
- `state` is one of `done`, `missed`, `today_open`, `today_done`, `upcoming`:
  - `upcoming` when `day > app_today()`;
  - `today_done` / `today_open` when `day = app_today()`, with or without the caller's entry;
  - `done` / `missed` when `day < app_today()`, with or without the caller's entry.
- Only the caller's (`auth.uid()`) entries count.
- Errors:
  - `P0002 'challenge not found'`: the challenge is not in the caller's group (from `challenge_in_my_group`).
  - `P0001 'this challenge has no check-in days'`: type is `total` or `progress`.
  - `P0001 'join the challenge first'`: the caller has no row in `challenge_members` with `left_at is null`.
- Who may call: any signed-in group member who is an active participant. `stable security invoker`; existing RLS (`challenges_read`, `challenge_members_read`, `challenge_entries_read`, all group-scoped) is enough. No grant or revoke: the default execute grant, as `my_training_history` has.
- Invariant (tested): `count(*) filter (where state in ('done','today_done'))` = `commit_progress(p_id, auth.uid()).done` for commit, and = the caller's `challenge_ranking(p_id).value` for consistency.

```sql
create function public.challenge_days(p_id uuid)
returns table (n int, day date, state text)
language plpgsql stable security invoker set search_path = public as $$
#variable_conflict use_column
declare c challenges := challenge_in_my_group(p_id); t date := app_today();
begin
  if c.type not in ('commit', 'consistency') then
    raise exception 'this challenge has no check-in days' using errcode = 'P0001';
  end if;
  if not exists (select 1 from challenge_members m
                  where m.challenge_id = c.id and m.user_id = auth.uid() and m.left_at is null) then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  return query
    select (d.d - c.start_day + 1)::int, d.d,
           case when d.d > t then 'upcoming'
                when d.d = t then case when e.day is null then 'today_open' else 'today_done' end
                when e.day is null then 'missed' else 'done' end
      from (select g::date as d from generate_series(c.start_day::timestamp, c.end_day::timestamp, interval '1 day') g) d
      left join challenge_entries e on e.challenge_id = c.id and e.user_id = auth.uid() and e.day = d.d
     order by d.d;
end $$;
```

**2. `public.create_challenge(p jsonb) returns uuid`**: `create or replace` with the same signature and body as in `20261128000700_challenges.sql`, plus one check before the insert:
- `tg numeric := (p->>'target')::numeric;` in `declare`, after `t`.
- `if t = 'consistency' and (tg is null or tg <= 0 or tg <> trunc(tg)) then raise exception 'a consistency challenge needs a target in whole days' using errcode = 'P0001'; end if;`
- A non-numeric target is rejected by the cast (`22P02`). Leader-only as before (`require_leader()`).

### Client API

`apps/web/src/shared/api/types.ts`:
```ts
export type CheckinDayState = 'done' | 'missed' | 'today_open' | 'today_done' | 'upcoming';
export interface CheckinDay { n: number; day: string; state: CheckinDayState }
```
- `Challenge` gains `myCheckins?: number | null;` with the doc comment `/** Consistency challenges the member has joined: their check-in day count (challenge_ranking value); otherwise null. */`. It is optional so existing fixtures keep compiling.
- `Api` gains, next to `challengeRanking`: `/** The member's own day states for a joined commit or consistency challenge (challenge_days). */ challengeDays(id: string): Promise<CheckinDay[]>;`

`supabaseApi.ts` and `local/localApi.ts`, each after `challengeRanking`:
```ts
challengeDays(id) { return rpc<CheckinDay[]>('challenge_days', { p_id: id }); },
```
- Both: `n` arrives as a number (int4) and `day` as `YYYY-MM-DD` (Supabase JSON; PGlite keeps 1082 as text, `localDb.ts` parsers).
- Both `challenges()` return objects gain `myCheckins`:
  - Supabase: `myCheckins: me && c.type === 'consistency' ? Number(ranking.find((r) => r.user_id === id)?.value ?? 0) : null`.
  - Local: the same with `c.joined` and `current`.

`apps/web/src/test/fakeApi.ts`: add `challengeDays: vi.fn(async () => []),` after `challengeRanking`.

`apps/web/src/shared/labels.ts`, `errorText`: add before the `not running` line `if (m.includes('target in whole days')) return 'Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.';`.

### UI

**New `apps/web/src/features/community/CheckinGrid.tsx`**: `export function CheckinGrid({ days }: { days: CheckinDay[] })`. It renders only the `ol`. Labels, kept in this file:
- `done` → `đã check-in`, class `done`
- `missed` → `không check-in`, class `missed`
- `today_open` → `hôm nay, chưa check-in`, class `today`
- `today_done` → `hôm nay, đã check-in`, class `done today`
- `upcoming` → `chưa tới`, class `upcoming`

`aria-label` = `` `Ngày ${d.n}, ${d.day.slice(8, 10)}/${d.day.slice(5, 7)}: ${label}` ``; visible text = `d.n`.

**`Challenges.tsx`, `ChallengeCard`**:
- Query: `const grid = useQuery({ queryKey: ['challenges', c.id, 'days'], queryFn: () => api.challengeDays(c.id), enabled: c.joined && (commit || c.type === 'consistency') });`
- The block `{p && (...)}` becomes the progress section for both types, shown when `c.joined && (commit ? p : c.type === 'consistency')`. In this order:
  1. `<div className="sec-h"><h3>Tiến độ của bạn</h3>` plus the existing pill (commit only; consistency has the heading alone).
  2. Grid slot:
     - `grid.isPending` → `<p className="small muted">Đang tải ngày check-in…</p>`
     - `grid.error` → `<p className="err" role="alert">{errorText(grid.error)}</p>`
     - `grid.data` → `<CheckinGrid days={grid.data} />`
  3. Line:
     - commit: the existing `<p className="small"><b>{`${p.done}/${p.need} ngày`}</b> cần đạt · còn {p.daysLeft} ngày</p>`;
     - consistency with target: `<p className="small"><b>{`${x}/${c.target} ngày`}</b></p>`;
     - consistency without target: `<p className="small"><b>{`${x} ngày`}</b> đã check-in</p>`;
     - `x = c.myCheckins ?? 0`.
  4. Commit only: the existing ended / not-possible messages.
  5. The check-in block, moved here from its current place (the block starting `{c.joined && running && (c.type === 'commit' || c.type === 'consistency') && (`), unchanged inside.
- Delete the `<div className="commit-progress">…</div>` (bar and minimum marker).
- `Rời challenge`, the join section and the total/progress log row stay where they are.
- Unsaved input: none in the grid. A failed check-in leaves the grid query untouched (no invalidation on error), so today's cell stays `hôm nay, chưa check-in`. Reload refetches.

**`ChallengeForm`**:
- After the `f.type === 'total'` block, add `{f.type === 'consistency' && <label className="field"><span>Mục tiêu (số ngày)</span><Input type="number" inputMode="numeric" min={1} step={1} value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>}`.
- `NewChallenge.target` becomes `f.type === 'total' && f.target ? Number(f.target) : f.type === 'consistency' ? Number(f.target) : null`.
- `valid` also requires `(f.type !== 'consistency' || (Number.isInteger(Number(f.target)) && Number(f.target) > 0))`.
- Disabled reason: `Tạo challenge` stays disabled until the target is a whole number above 0, as other invalid fields do today (no extra text, the existing pattern).

**`apps/web/src/shared/styles/app.css`**: delete the two `.commit-progress` rules. Add after the `.profile-strip i.today` rule:
```css
.checkin-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: var(--sp-1); }
.checkin-grid li { aspect-ratio: 1; min-height: 22px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--surface-2); color: var(--fg); font-size: var(--fs-caption); line-height: var(--lh-caption); font-weight: 700; font-variant-numeric: tabular-nums; }
.checkin-grid li.upcoming { background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--muted); }
.checkin-grid li.done { background: var(--flame); color: var(--on-flame); }
.checkin-grid li.today { outline: 2px solid var(--flame); outline-offset: 1px; }
```

### Seed (`apps/web/src/shared/api/local/seed.ts`)
Trial state lives in memory and is reseeded on every load, so the app needs no version rule.
- In the leader block after `futureChallenge`, add `consistencyChallenge` through `create_challenge`: `{ name: 'Chăm chỉ 30 ngày', type: 'consistency', target: 26, start_day: addDays(today, -4), end_day: addDays(today, 25) }`.
- Return it in the ids object and add `consistencyChallenge: string` to the `seedChallengeProgress` parameter type.
- In `seedChallengeProgress`, add `const steady = ['Phi Le', 'Đông', 'Nhật'];` with membership rows `steady.map((name) => [challenges.consistencyChallenge, ids[name]!, null])`.
- Entries, inserted as the existing rows are (past days cannot go through `log_challenge`):
  - Đông on `addDays(today, -4)` and `addDays(today, -2)` (days 1 and 3);
  - Phi Le on days 1 to 4 (`-4`..`-1`);
  - Nhật on day 1.
- Update the file's first-line comment to mention "Chăm chỉ 30 ngày".

### Prototype (`prototype/index.html`, `[proto]`)
1. Seed: add to `challenges` after `c3`:
   ```js
   {id:'c-chk',name:'Chăm chỉ 30 ngày',type:'consistency',ex:null,start:off(-4),end:off(25),target:26,team:0,by:'phi',participants:['phi','dong','nhat'],progress:{phi:{v:4,days:[off(-4),off(-3),off(-2),off(-1)],last:off(-1)},dong:{v:2,days:[off(-4),off(-2)],last:off(-2)},nhat:{v:1,days:[off(-4)],last:off(-4)}},prevRank:{}}
   ```
   Bump `ver:12` to `ver:13` in the seed's return object and in the `s.ver===12` check.
2. A `checkinGrid(c, id)` helper next to `commitInfo` returns `<ol class="checkin-grid" aria-label="Ngày check-in">…</ol>` with the same states, labels, classes and day numbers as `CheckinGrid.tsx`. It reads `c.progress[id].days` and `TODAY`, and copies the five CSS rules into the prototype `<style>` (the tokens exist there).
3. `vCommit`:
   - Replace the `<div class="commit-bar">…</div>` line with `${checkinGrid(c,m.id)}`.
   - Change the line after it to `<p class="small"><b>${info.done}/${info.need} ngày</b> cần đạt · còn ${info.left} ngày</p>`.
   - Delete the `.commit-bar` CSS rules.
4. `vChallenge` consistency branch: when `joined`, insert before `${logUI}` `<div class="sec-h"><h3>Tiến độ của bạn</h3></div>${checkinGrid(c,m.id)}<p class="small"><b>${(mp.days||[]).length}${c.target?'/'+c.target+' ngày</b>':' ngày</b> đã check-in'}</p>`.
5. The click handler `case 'logc':` also does `if(c.type==='consistency'){p.days=p.days||[];if(!p.days.includes(TODAY))p.days.push(TODAY)}`.
6. Challenge form submit: when `type==='consistency'` and `!(Number.isInteger(+val('cf-target'))&&+val('cf-target')>0)`, set `ui.err='Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.'`. Insert it in the `else if` chain before the `else{` that creates the challenge.
7. Then run `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype` and `npm run visual:compare -w @calis/web -- --workers=1`.

## Module map

Four parts. A, B and D touch disjoint files and run in parallel. C needs A and B merged to run its tests, but its files are disjoint, so it can be written in parallel.

**Part A `[db]`** (imitate `supabase/tests/challenges-notifications.test.ts` and its helpers `challenge`, `beforePhoto`, `progress`, `checkinDays`)
- Create `supabase/migrations/20261128002200_challenge_checkin_grid.sql`.
- Create `supabase/tests/challenge-checkin-grid.test.ts`. Header: `// spec: openspec/changes/challenge-checkin-grid/specs/challenges/spec.md (Check-in day grid, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — "today" is 2026-12-19.` `setupGroup('2026-12-19')`. No mocks.
- Command: `npm test -w @calis/db -- tests/challenge-checkin-grid.test.ts`.

**Part B `[ui]`** (imitate `apps/web/src/features/community/photos.test.tsx`: renders `GroupScreen`, opens tab `Challenge`, clicks the row)
- Edit:
  - `apps/web/src/shared/api/types.ts`
  - `apps/web/src/shared/api/supabaseApi.ts`
  - `apps/web/src/shared/api/local/localApi.ts`
  - `apps/web/src/test/fakeApi.ts`
  - `apps/web/src/shared/labels.ts`
  - `apps/web/src/features/community/Challenges.tsx`
  - `apps/web/src/shared/styles/app.css`
- Create:
  - `apps/web/src/features/community/CheckinGrid.tsx`
  - `apps/web/src/features/community/checkin-grid.test.tsx`
- Test file mocks: `vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`, exactly as `photos.test.tsx`. The rendered `GroupScreen` tree reads only `api` from that module (checked: nothing in `features/community` or `shared/*` imports `trial` or `configured`). `api` methods the tree calls: `me`, `feed`, `roster`, `challenges`, `challengeRanking`, `challengeDays`, `lessons`, `challengeParticipantPhotos`, `logChallenge`, `joinChallenge`, `uploadPhoto`, `leaveChallenge`, `createChallenge`, `exercises`, `today`. All come from `fakeApi()`; override `challenges` and `challengeDays` per test.
- Header: `// spec: challenges (Check-in day grid, Check-in grid on the card, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — change challenge-checkin-grid`.
- `TODAY` is `2026-11-26`; build `CheckinDay[]` fixtures with a local helper `days(start: string, total: number, done: number[], todayN: number | null)`.
- Existing tests that must stay green unchanged: `group.test.tsx` ("shows commitment progress against days needed") and `photos.test.tsx`.
- Commands: `npm test -w @calis/web -- src/features/community/checkin-grid.test.tsx src/features/community/group.test.tsx src/features/community/photos.test.tsx` and `npm run typecheck`.

**Part C `[seed + e2e]`** (imitate the `Minimum no longer reachable` test in `apps/web/e2e/journeys.spec.ts` and the `SCREENS` rows in `apps/web/e2e/layout.spec.ts`)
- Edit `apps/web/src/shared/api/local/seed.ts`, `apps/web/e2e/journeys.spec.ts` and `apps/web/e2e/layout.spec.ts`.
- `layout.spec.ts` gains two `SCREENS` rows, each opening a row by `page.getByRole('button', { name: /…/ }).click()`:
  - `['Nhóm, challenge cam kết', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Thử thách 23 ngày/ }).click()]]`
  - `['Nhóm, challenge chăm chỉ', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Chăm chỉ 30 ngày/ }).click()]]`
- Commands: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts`.

**Part D `[proto]`**
- Edit `prototype/index.html`; rebuilt outputs go to `demo/index.html` and `prototype/chakra/dist/`. Steps in Contract › Prototype.

**Docs (TL at close):** `docs/ui-spec.md` (D6 text), `knowledge/decisions/ui-spec.md` if it holds the same table, `knowledge/product/overview.md`, `knowledge/log.md`.

## Test strategy

Each test is named exactly after its scenario. DB = `supabase/tests/challenge-checkin-grid.test.ts`; UI = `apps/web/src/features/community/checkin-grid.test.tsx`; E2E = `apps/web/e2e/journeys.spec.ts`.

| Scenario | Layer | How |
|---|---|---|
| One cell per challenge day | DB, UI | DB: 23 rows, `n` 1..23, days ascending. UI: 23 `listitem`s named `Ngày 1, …` to `Ngày 23, …` |
| Checked-in days and missed days | DB, E2E | DB: `checkinDays` for days 1–12 on a challenge started 13 days ago. E2E as Đông on the seed |
| Today before check-in and upcoming days | DB, E2E | same data; cell 14 `today_open`, 15–23 `upcoming` |
| Checked cells match the day count | DB, UI | DB: 2 `done` = `commit_progress.done` = 2 on a 30-day 75% challenge. UI: 30 cells, 2 `đã check-in`, text `2/23 ngày cần đạt` |
| Days before joining show as missed | DB | Leo joins (before photo) on day 3 of a challenge started two days ago |
| Upcoming challenge has no today cell | DB | all `upcoming` |
| Ended challenge has no today cell | DB | `checkinDays` 20 of 30; challenge ended yesterday |
| Today follows Vietnam time | DB + M1 | DB: `set app.today = ''`, `set timezone = 'UTC'`; the `today_*` row's day equals `(now() at time zone 'Asia/Ho_Chi_Minh')::date`. M1 covers the clock |
| Card order is pill, grid, line, button | UI | `compareDocumentPosition` across pill, `list` `Ngày check-in`, text `0/23 ngày cần đạt · còn 28 ngày`, button |
| Grid shows a loading text | UI | `challengeDays` returns a never-resolving promise |
| Grid load failure keeps check-in usable | UI | `challengeDays` rejects; alert `Có lỗi xảy ra, thử lại sau nhé.`; no list; button enabled and `logChallenge` called on tap |
| Grid appears right after joining | UI | `challenges` first `joined:false`, then `joined:true` after `joinChallenge`; 30 cells appear without remount |
| Check-in marks today in the grid | DB, UI, E2E | DB: `log_challenge` then `today_done`. UI: second `challengeDays` result shows `hôm nay, đã check-in`. E2E: Đông in "Core 30 ngày", cell 3 |
| Checked-in today survives reload | DB | a fresh `challenge_days` call after `log_challenge` returns `today_done`. Trial mode reseeds on reload, so e2e cannot keep the check-in |
| Failed check-in leaves today unchecked | UI | `logChallenge` rejects; cell 3 unchanged; alert; button enabled |
| Tapping a past cell checks in nothing | UI | the cell has no `button` role (`queryByRole('button', { name: /^Ngày 13/ })` is null); clicking it calls no API |
| Grid shows only my own days | DB, E2E | DB: Nhật's entry does not change Đông's rows. E2E: Đông in "Core 30 ngày", cell 2 `không check-in` |
| Member who has not joined sees no grid | DB, UI | DB: `challenge_days` raises `join the challenge first`. UI: no `list` `Ngày check-in`, `challengeDays` not called, `Tham gia challenge` shown |
| Leader who has not joined sees no grid | UI | `fakeApi(phi)` |
| Consistency challenge shows the grid | DB, UI | states for days 1 and 3 done, 2 and 4 missed, 5 today |
| Consistency summary line shows the target | UI | `myCheckins: 2`, `target: 26`; order list → `2/26 ngày` → button; no pill |
| Leaving a consistency challenge hides the grid | UI | after `leaveChallenge`, `challenges` returns `joined:false` |
| Rejoining keeps earlier check-ins | DB | pin day 1, 2: `log_challenge`; day 2: `leave_challenge`; day 5: `join_challenge`, then states |
| Total challenge shows no grid | DB, UI | DB raises `this challenge has no check-in days`; UI: no list |
| Progress challenge shows no grid | UI | no list, `challengeDays` not called |
| Grid replaces the progress bar | UI, E2E | UI: no `.commit-progress`, no `[title^="Mốc"]`. E2E: Đông, "Thử thách 23 ngày", pill `Không thể đạt 96%`, line `12/23 ngày cần đạt · còn 10 ngày`, no element with title `Mốc 96%` |
| Create form asks for a consistency target | UI | as leader: type `Chăm chỉ (số ngày)`; empty, `0`, `2.5` → `Tạo challenge` disabled; `26` → enabled |
| Create consistency challenge with a target | DB, UI | DB: saved `target = 26`. UI: `createChallenge` called with `type: 'consistency', target: 26`; a joined fixture with `myCheckins: 0` shows `0/26 ngày` |
| Consistency challenge without a target is rejected | DB | null, 0 and 2.5 each raise; `count(*)` of challenges unchanged |
| Old consistency challenge without a target | UI | `target: null`, `myCheckins: 2` → `2 ngày đã check-in` |

In DB tests, select `n, day::text as day, state` from `challenge_days`: the test harness's PGlite has no date parser, so a bare `day` comes back as a JS `Date`. The SA ran the Contract SQL against all migrations in PGlite on 2026-12-19: 23 rows, day 13 `missed`, 14 `today_open`, 15 `upcoming`, `commit_progress.done` = 12 = `done` cells; targets null, 0 and 2.5 rejected, 26 accepted; a total challenge raised `this challenge has no check-in days`.

Also in DB: the invariant from Contract §1 for consistency (`done` count = `challenge_ranking.value`), inside "Consistency challenge shows the grid".

Layout: the two new `layout.spec.ts` screens at 360px (no text under 11px; cells are not controls, so the 44px probe ignores them). The TL checks the touched screens by hand at 320–1280px in light and dark.

**M1 (manual, by design):** "Today follows Vietnam time" at 00:30 Vietnam time.
- Why it is manual: the Postgres clock cannot be moved in PGlite tests, and the pinned `app.today` skips the conversion. The DB test proves `challenge_days` uses `app_today()`; `app_today()`'s conversion is existing, approved code.
- Check: open trial mode between 00:00 and 06:59 Vietnam time and confirm today's cell is the Vietnam date.

Full gate: `npm run check`, then `npm run e2e -w @calis/web -- --workers=1`.

## Risks / Trade-offs

- [`plpgsql` OUT names `n`, `day`, `state` collide with column names] → `#variable_conflict use_column` and every column qualified (`e.day`, `d.d`).
- [`challenge_days` called for a card the member just left] → the query is disabled once `joined` is false; a stale call raises `join the challenge first`, which only the hidden grid would show.
- [Card left open across midnight] → the grid shows yesterday as today until a refetch; `log_challenge` records the new Vietnam date and its invalidation refetches the grid. React Query's refetch on window focus (default on) also refreshes it.
- [A second device checks in] → visible after a refetch (focus or reload); `log_challenge` is idempotent (`on conflict do nothing`).
- [Consistency challenges in production with a null target] → they show `{x} ngày đã check-in` (D5). Nothing breaks: the check applies only to new ones.
- [The seed's new live row changes the challenge list] → the prototype mirrors it (Part D) and visual parity reruns; `group-challenges` will differ until both are rebuilt.
- [Group-readable entries] → "own days only" is a screen rule; entries remain readable by the group as the ranking needs. Not a privacy change.

## Migration Plan

1. Deploy the migration (one `create function`, one `create or replace function`). No data change; existing rows untouched.
2. Deploy the web app. An old cached client keeps working (it never calls `challenge_days`), except one case: its form sends no target for a consistency challenge, so the leader gets the new error until the PWA updates. Only the leader creates challenges.
3. Rollback: `drop function public.challenge_days(uuid);` and re-run the `create_challenge` body from `20261128000700_challenges.sql` in a new migration. The client hides the grid when `challengeDays` fails (alert only), so the card keeps working.
