# Design: edit-challenge

## Context

See proposal.md (Why, What Changes) and `specs/challenges/spec.md` (approved at GATE 1, 2026-12-29). Facts from the code this design stands on (spec-review.md, parts 1 and 2):

- A challenge can only be created (`create_challenge`, `20261128002200_challenge_checkin_grid.sql:26-41`). `challenges` has a read policy only (`000700:47`), so every write goes through a `security definer` function.
- Progress and ranking are computed live from the challenge's own columns (`commit_progress` `000700:129-146`, `challenge_ranking` `001700:125-147`, `challenge_days` `002200:3-24`), so editing a running challenge's dates or targets would rewrite past results. That is why the stakeholder's "running: name, description and reward only" rule matters.
- `join_challenge` reads the challenge without a lock (`001700:114`). A plain `update` takes FOR NO KEY UPDATE, which does not block the FOR KEY SHARE lock that the join's foreign-key insert takes.
- Older clients (installed iOS builds, cached PWAs) read named columns of `challenges` through PostgREST (`supabaseApi.ts:197-198`), call `commit_progress`, `challenge_ranking`, `challenge_days`, `join_challenge`, `leave_challenge`, `log_challenge` and `set_after_photo`, and map errors through their own `errorText` (`labels.ts:45-62`, first match wins).
- PGlite has one connection: the order of calls is testable, truly simultaneous transactions are not.

## Goals / Non-Goals

**Goals**
- One migration with every rule in the database: edit, delete, cancel, the lock that makes joins safe, and the cancelled state in every function that judges or computes a challenge.
- The migration is safe to apply while the old web and old iOS builds run against it.
- Up to three devs in parallel on disjoint files.

**Non-Goals**
- No change to `create_challenge`. The new columns have defaults, and the create form keeps its behaviour (proposal, Out of scope).
- No new dependency, no Supabase-only migration, no storage policy (Q2 (a): the before photo is kept).
- No trial-seed change, and no new check-in day state.
- No shared field component between the create and edit forms (D7).

## Decisions

### D1. Cancel is a stored fact: `cancelled_on date`, `cancelled_by uuid`
A cancel stores the Vietnam day and the canceller. "Cancelled" is never worked out from the dates, so it still holds after the original end day, and `end_day` is never rewritten (snapshot history).
Rejected:
- Moving `end_day` to the cancel day. It rewrites history, and old builds would then show the penalty.
- A `status` enum. It duplicates what the dates already say for upcoming, running and ended.

### D2. One version number, bumped only by edits
The new column `version int not null default 0` is bumped by `update_challenge` and nothing else. The form sends the version it opened with. Under the row lock, a different stored version refuses the save with `this challenge was changed by someone else` (Q3 (b)). Joins, leaves, check-ins, cancel and delete do not touch it, so member activity never blocks a save. Delete and cancel ignore it.
- **Lost response on retry.** If a stale save would change nothing (every field it sends already holds that value), it succeeds as a no-op. So a retry after a lost response does not trip the check ("Retry after a failed request saves").
- **The form freezes what it opened with** (FB-4 fix). `ChallengeEditForm` keeps the challenge, the mode, the saved baseline, the validity and the version from the moment it opened; a refetch while it is open changes none of them, only `c.participants` (the type lock) stays live. Without this a refetch would hand the form the other editor's version and defeat "refuse the second save". The caller must not remount the form or give it a `key` that changes with the data. Known edge, accepted: if someone joins after the leader picked another type, the select locks on the new type, the database refuses with `members have joined…`, and the leader presses `Hủy`.
- **Rejected: `updated_at` timestamps.** Clock precision and the PGlite/Postgres differences make equality fragile; an integer is exact.

### D3. The client sends only changed fields
`update_challenge(p_id, p_version, p jsonb)` treats a key that is absent as unchanged. It also treats a key whose value equals the stored one, after the create normalisation, as unchanged. A form opened before the start that only renames therefore passes after the start, and a running progress challenge never trips on its `exercise_id`.
Rejected: a whole-form save. The form cannot even send every field today, because `Challenge` has no `exerciseId` (`types.ts:120-146`).

### D4. Row locks: edit, delete and cancel take FOR UPDATE; join, leave, log and the after photo take FOR SHARE
The new helper `lock_challenge(p_id, p_exclusive)` does `select … for update` or `for share`. FOR SHARE conflicts with FOR UPDATE, so:
- a join can never commit between a type change's participant count and its write;
- a check-in can never land after a cancel it raced.

Every function locks the challenge first and member rows after, so there is no deadlock. `log_challenge` today locks the member row first (`001700:153`); the new version reverses that order.
Rejected: SERIALIZABLE isolation. Supabase runs READ COMMITTED, and every caller would need a retry loop.

### D5. Older builds: `commit_progress` returns no row for a cancelled challenge (CN2, chosen)
The new web reads `challenge_commit_progress`, which has the same columns and the cancelled rules. The old `commit_progress` keeps its signature but returns zero rows when the challenge is cancelled. An older build then hides the whole commit progress block (`supabaseApi.ts:207-208` → `Challenges.tsx:136`): the pill, `Không thể đạt…`, `Chưa đạt. Hình phạt: …` and `Check-in hôm nay` of a commit challenge. A penalty for a cancelled commit challenge therefore never reaches an older build either.
- Consistency challenges in older builds still show `Check-in hôm nay`. The database refuses it with a message the old mapper shows as `Challenge chưa bắt đầu hoặc đã kết thúc.` This is accepted by the spec ("Older app and a cancelled challenge") and covered by M2.
- Cost: one extra function.

Rejected: return truthful rows. Old builds would print `Chưa đạt. Hình phạt: …` after the end day, against "không tính phạt".

### D6. One refusal message for a cancelled challenge, worded for both mappers
`this challenge was cancelled and is not running` (P0001):
- the old mapper hits `not running` (`labels.ts:60`) and shows `Challenge chưa bắt đầu hoặc đã kết thúc.`;
- the new mapper tests `was cancelled` before any other key.

None of the new messages contains an earlier key of the old mapper (`reason`, `before photo`, `only the leader`, `expired`, `has ended`, `not running`), except this one on purpose.

### D7. The edit form is its own file, not shared with the create form
`ChallengeEditForm.tsx` repeats the create form's fields (`Challenges.tsx:262-298`) with saved values, a running mode and a locked type. Extracting shared fields would make three cards edit `Challenges.tsx` at once. The two forms differ in mode, lock and diff anyway.
Cost: about 60 lines repeated. A later change may merge them.

### D8. Grid of a cancelled challenge uses the existing states only (Q-C1 (a))
`challenge_days` returns `done` or `missed` for every day of a cancelled challenge. A new state value would render with no class or label in older builds (`CheckinGrid.tsx:23` indexes `CLASS[d.state]`).

### D9. Shares stop at the cancel day
The ranking's divisor becomes `least(app_today(), end_day, cancelled_on) - start_day + 1`; `least` ignores the null of a challenge that is not cancelled. `challenge_commit_progress` counts elapsed days to the cancel day.

## Contract

### Database: new migration `supabase/migrations/20261128002600_edit_challenge.sql`

Header: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change edit-challenge: edit, delete and cancel a challenge; the cancelled state in every reader.`

The SQL below is the contract. Function bodies not shown are copied unchanged from the migration named.

```sql
alter table public.challenges
  add column version int not null default 0,
  add column cancelled_on date,
  add column cancelled_by uuid references public.profiles (id) on delete set null,
  add constraint challenges_cancel_in_range check (cancelled_on is null or cancelled_on between start_day and end_day);

-- The challenge in the caller's group, locked: for update (edit, delete, cancel) or for share (join, leave, log, after photo).
create function public.lock_challenge(p_id uuid, p_exclusive boolean) returns public.challenges
language plpgsql security definer set search_path = public as $$
declare c challenges;
begin
  if p_exclusive then
    select * into c from challenges where id = p_id and group_id = my_group() for update;
  else
    select * into c from challenges where id = p_id and group_id = my_group() for share;
  end if;
  if not found then raise exception 'challenge not found' using errcode = 'P0002'; end if;
  return c;
end $$;
revoke execute on function public.lock_challenge(uuid, boolean) from public, anon, authenticated;

create function public.refuse_cancelled(c public.challenges) returns void
language plpgsql as $$
begin
  if c.cancelled_on is not null then
    raise exception 'this challenge was cancelled and is not running' using errcode = 'P0001';
  end if;
end $$;
revoke execute on function public.refuse_cancelled(public.challenges) from public, anon, authenticated;
```

**`update_challenge(p_id uuid, p_version int, p jsonb) returns int`** (the new version). `security definer`, `search_path = public`; callable by `authenticated`.
- Keys of `p`, all optional: `name`, `type`, `start_day`, `end_day`, `target`, `team_target`, `min_rate`, `penalty`, `lesson_id`, `exercise_id`, `description`, `reward`. JSON null clears a field.
- Steps, in this order; the first refusal wins:

| # | Step | Refusal (errcode, message) |
|---|---|---|
| 1 | `g := require_leader()` | 42501 `only the leader can do this` (existing) |
| 2 | `c := lock_challenge(p_id, true)` | P0002 `challenge not found` |
| 3 | any key outside the list | 22023 `unknown challenge field <key>` |
| 4 | `refuse_cancelled(c)` | P0001 `this challenge was cancelled and is not running` |
| 5 | `app_today() > c.end_day` | P0001 `an ended challenge cannot be edited` |
| 6 | Build `n` from `c` with each sent key applied (below). `changed` := the fields where `n` is distinct from `c`. If `changed` is empty, return `c.version` (no write, no bump). | |
| 7 | `c.version <> p_version` | P0001 `this challenge was changed by someone else` |
| 8 | `app_today() >= c.start_day` and `changed` has a field outside `name`, `description`, `reward` | P0001 `a started challenge only takes a new name, description or reward` |
| 9 | `type` in `changed` and a member of `c` with `left_at is null` exists | P0001 `members have joined, so the type cannot change` |
| 10 | `start_day` in `changed` and `n.start_day < app_today()` | P0001 `the start day cannot be before today` |
| 11 | `name` in `changed` and `n.name` is null or `''` | P0001 `a challenge needs a name` |
| 12 | `start_day` or `end_day` in `changed` and `n.end_day < n.start_day` | P0001 `the end day cannot be before the start day` |
| 13 | `type` or `target` in `changed`, `n.type = 'consistency'` and (`n.target` is null, `<= 0` or not whole) | P0001 `a consistency challenge needs a target in whole days` (the create message) |
| 14 | `type` or `min_rate` in `changed` and `n.min_rate` outside (0, 1] while `n.type = 'commit'` | P0001 `the minimum rate must be above 0 and at most 1` |
| 15 | `update challenges set <every field> = n.<field>, version = c.version + 1 where id = c.id`; return `c.version + 1` | |

- Building `n` (normalising like the create form and `create_challenge`):
  - `name`: `trim(p->>'name')`.
  - `penalty`, `description`, `reward`: `nullif(trim(p->>k), '')`.
  - `exercise_id`: `nullif(p->>'exercise_id', '')`.
  - `lesson_id`: `nullif(p->>'lesson_id', '')::uuid`.
  - `type`: `::challenge_type`; `start_day`, `end_day`: `::date`; `target`, `team_target`, `min_rate`: `::numeric`.
  - After the keys are applied: `n.min_rate := case when n.type = 'commit' then coalesce(n.min_rate, 0.75) end`.
- **Known, accepted (Team Lead, 2026-12-29):** a JSON null for `start_day`, `end_day` or `type` reaches step 15 and the table's not-null constraint raises `23502` with a raw message (the mapper shows the generic error) instead of a named one. The transaction rolls back and the row is unchanged. The edit form's `draftValid` requires both dates and a type, so no client of ours sends it, and no approved scenario asks for a named text.
- Step 6 runs before step 7 on purpose (D2): a stale save that changes nothing is a success.
- Steps 11–14 check only changed fields. A running consistency challenge created before the target rule can still be renamed.
- No notification and no feed event.

**`delete_challenge(p_id uuid) returns void`**, `security definer`:
1. `require_leader()`;
2. `c := lock_challenge(p_id, true)`;
3. `refuse_cancelled(c)`;
4. if `app_today() >= c.start_day`: P0001 `only an upcoming challenge can be deleted`;
5. `delete from feed_events where group_id = c.group_id and kind = 'challenge_rank' and payload->>'challenge_id' = c.id::text` (none by the real path; it keeps the feed clean);
6. `delete from challenges where id = c.id`. Members and entries are removed by `on delete cascade`.

`photos` rows and storage files are not touched (Q2 (a)). No version check (spec: Delete and cancel do not check for edits).

**`cancel_challenge(p_id uuid) returns void`**, `security definer`:
1. `require_leader()`;
2. `c := lock_challenge(p_id, true)`;
3. `refuse_cancelled(c)` (this answers a second cancel and leaves the first one untouched);
4. if `app_today() < c.start_day or app_today() > c.end_day`: P0001 `only a running challenge can be cancelled`;
5. `update challenges set cancelled_on = app_today(), cancelled_by = auth.uid() where id = c.id`. `version` is unchanged.

**Replaced functions (same signatures, same return types):**

| Function | From | Change |
|---|---|---|
| `join_challenge(uuid, uuid)` | `001700:112-123` | `c := lock_challenge(p_id, false)`, then `perform refuse_cancelled(c)`, then the existing ended check, photo check and insert |
| `leave_challenge(uuid)` | `001700:62-71` | `lock_challenge(p_id, false)`, `refuse_cancelled`, then the existing body |
| `log_challenge(uuid, numeric)` | `001700:149-174` | `lock_challenge(p_id, false)` first, `refuse_cancelled`, then the existing body (member row `for update` after the challenge lock) |
| `set_after_photo(uuid, uuid)` | `000700:89-101` | `lock_challenge(p_id, false)`, `refuse_cancelled`, then the existing body |
| `challenge_ranking(uuid)` | `001700:125-147` | divisor `greatest(1, least(app_today(), c.end_day, c.cancelled_on) - c.start_day + 1)` |
| `challenge_days(uuid)` | `002200:3-24` | first `case` branch: `when c.cancelled_on is not null then case when e.day is null then 'missed' else 'done' end` |
| `commit_progress(uuid, uuid)` | `000700:129-146` | `if (challenge_in_my_group(p_id)).cancelled_on is not null then return; end if; return query select * from challenge_commit_progress(p_id, p_user);` |

**New `challenge_commit_progress(p_id uuid, p_user uuid)`**, same `returns table (total int, need int, done int, days_left int, rate numeric, possible boolean, passed boolean, penalised boolean)`, `stable security definer`:
- Not cancelled: the body of `commit_progress` (`000700:132-145`), unchanged.
- Cancelled: `tot`, `nd` and `dn` as today; `elapsed := c.cancelled_on - c.start_day + 1`; returns `tot, nd, dn, 0, dn::numeric / elapsed, dn >= nd, dn >= nd, false`.

Unchanged: `create_challenge`, `challenge_in_my_group`, `challenge_participant_photos`, every policy. RLS: the table stays read-only to clients. The new columns are readable by the group under `challenges_read`; that is fine, since they hold no private data.

### Client API (`apps/web/src/shared/api/types.ts`)

```ts
export interface Challenge { /* existing fields */
  exerciseId?: string | null;
  /** The Vietnam day it was cancelled; null or absent: not cancelled. */
  cancelledOn?: string | null;
  /** Bumped by every saved edit; the edit form sends the one it opened with. */
  version?: number;
}
export interface ChallengePatch {
  name?: string; type?: ChallengeType; startDay?: string; endDay?: string; minRate?: number | null; penalty?: string | null;
  target?: number | null; teamTarget?: number | null; exerciseId?: string | null; lessonId?: string | null;
  description?: string | null; reward?: string | null;
}
// in interface Api, after createChallenge:
  /** Sends only the changed fields; returns the new version. */
  updateChallenge(id: string, version: number, patch: ChallengePatch): Promise<number>;
  deleteChallenge(id: string): Promise<void>;
  cancelChallenge(id: string): Promise<void>;
```

The new fields are optional, so the existing test fixtures that build `Challenge` objects keep compiling.

| Method | `supabaseApi.ts` and `local/localApi.ts` (one to one) |
|---|---|
| `challenges()` | Also select `exercise_id, cancelled_on, version`. Map them to `exerciseId`, `cancelledOn`, `version`. The commit progress call becomes `rpc('challenge_commit_progress', { p_id, p_user })`. |
| `updateChallenge` | `rpc<number>('update_challenge', { p_id: id, p_version: version, p })`. `p` holds only the patch keys present, in snake case (`startDay`→`start_day`, `endDay`→`end_day`, `minRate`→`min_rate`, `teamTarget`→`team_target`, `exerciseId`→`exercise_id`, `lessonId`→`lesson_id`). |
| `deleteChallenge` | `rpc('delete_challenge', { p_id: id })` |
| `cancelChallenge` | `rpc('cancel_challenge', { p_id: id })` |

`test/fakeApi.ts`: `updateChallenge: vi.fn(async () => 1)`, `deleteChallenge: vi.fn(async () => undefined)`, `cancelChallenge: vi.fn(async () => undefined)`.

`shared/labels.ts` `errorText`: insert these lines first in the function, before the line testing `"cannot change the leader's level or days"`:

```ts
if (m.includes('challenge not found')) return 'Challenge này không còn nữa.';
if (m.includes('was cancelled')) return 'Challenge đã hủy nên không thay đổi được nữa.';
if (m.includes('changed by someone else')) return 'Challenge vừa được người khác sửa. Mở lại để xem bản mới.';
if (m.includes('only a running challenge can be cancelled')) return 'Chỉ hủy được challenge đang chạy.';
if (m.includes('only an upcoming challenge can be deleted')) return 'Chỉ xóa được challenge chưa bắt đầu.';
if (m.includes('an ended challenge cannot be edited')) return 'Challenge đã kết thúc nên không sửa được nữa.';
if (m.includes('a started challenge only takes')) return 'Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.';
if (m.includes('the type cannot change')) return 'Đã có người tham gia nên không đổi được loại challenge.';
if (m.includes('start day cannot be before today')) return 'Ngày bắt đầu không được trước hôm nay.';
if (m.includes('needs a name')) return 'Challenge cần có tên.';
if (m.includes('end day cannot be before the start day')) return 'Ngày kết thúc không được trước ngày bắt đầu.';
if (m.includes('minimum rate must be')) return 'Tỉ lệ tối thiểu phải từ 1 đến 100%.';
```

The last two cannot be reached through the form, which disables `Lưu thay đổi` first. Their texts are new and follow the approved style (Q7).

### Pure helpers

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

`apps/web/src/features/community/challengePatch.ts` (FB-4):

```ts
export interface ChallengeDraft { name: string; type: ChallengeType; startDay: string; endDay: string; minPct: number; penalty: string;
  target: string; teamTarget: string; exerciseId: string; lessonId: string; description: string; reward: string }
export function draftOf(c: Challenge): ChallengeDraft;   // nulls → '', minPct = Math.round((c.minRate ?? 0.75) * 100), numbers → String
export function challengePatch(saved: Challenge, d: ChallengeDraft, mode: EditMode): ChallengePatch;
export function draftValid(d: ChallengeDraft, mode: EditMode, today: string): boolean;
```

- **Normalising a draft** (as `ChallengeForm` builds `NewChallenge`, `Challenges.tsx:246-251`):
  - `name`: `trim`.
  - `penalty`, `description`, `reward`: `trim() || null`. `penalty` is kept for every type, so a hidden stored penalty is never cleared.
  - `minRate`: `type === 'commit' ? minPct / 100 : null`.
  - `target`: `total` → `Number` or null; `consistency` → `Number`; otherwise null.
  - `teamTarget`: `total` with a value → `Number`; otherwise null.
  - `exerciseId`: `total` or `progress` → value or null; otherwise null.
  - `lessonId`: `commit` → value or null; otherwise null.
- **Normalising `saved`:** the same fields from `Challenge`, with absent values as null.
- **`challengePatch`** returns the keys whose normalised values differ. In `running` mode it compares only `name`, `description` and `reward`.
- **`draftValid`:**
  - `upcoming`: the create form's `valid` (`Challenges.tsx:258-260`) and `startDay >= today`.
  - `running`: `name.trim() !== ''`.

### UI states (exact texts)

**Leader controls, `ChallengeLeadControls({ c, onDeleted })`**, mounted on the challenge page right after `</header>` (FB-6). It renders nothing unless `leads(me.role)` and `leadActions` allows something.

Buttons row (`div.row`):
- `Sửa challenge` (`btn`) when `edit` is set;
- `Xóa challenge` (`btn`, `tone="danger"`) when `canDelete`;
- `Hủy challenge` (`btn`, `tone="danger"`) when `canCancel`.
- The row is hidden while the edit form is open.
- `Sửa challenge` is disabled while `useIsFetching({ queryKey: ['challenges'] }) > 0`, so the form never opens on a stale version.

**Edit form, `ChallengeEditForm({ c, mode, onClose })`**, a `Panel` with `aria-label="Sửa challenge"` and `<h3>Sửa challenge</h3>`.
- `mode` is fixed when the form opens. A form that stays open past midnight keeps its fields, and the database judges the save.
- **`upcoming`:** the create form's fields in the same order and with the same labels, filled with `draftOf(c)`. When `c.participants > 0`, the `Loại` select is disabled and `<p className="small muted">Đã có người tham gia nên không đổi được loại challenge.</p>` follows it. The `Bắt đầu` input gets `min={today}`.
- **`running`:** only `Tên challenge`, `Mô tả` and `Phần thưởng`, under `<p className="small muted">Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.</p>`.
- **Buttons:** `Lưu thay đổi` (`btn pri`) and `Hủy` (`btn`).
  - `Lưu thay đổi` is disabled when `!draftValid` or while saving (`loading`).
  - An empty patch closes the form with no call.
- **Saving:** `api.updateChallenge(c.id, c.version ?? 0, patch)`.
- **Success:**
  1. Set the cached `['challenges']` entry for `c.id` to the patched values and the returned version (`qc.setQueryData`).
  2. Invalidate `['challenges']`.
  3. Close the form.
- **Error:** `<p className="err" role="alert">{errorText(e)}</p>` inside the form. The input is kept, and **no** invalidation runs: a refetch would replace the page of a deleted challenge and hide the message.
- **`Hủy`:** closes the form and invalidates `['challenges']`, so reopening shows the newer version.
- **Unsaved input (Q4 (a)):** kept only in component state. `Hủy`, `← Tất cả challenge`, another tab or a reload drop it, with no warning.

**Delete dialog:** `ConfirmDialog` with:
- `title="Xóa challenge này?"`;
- body `{n} người đã tham gia sẽ mất đăng ký.` (n = `c.participants`), or `Chưa ai tham gia.` when n is 0;
- `confirmLabel="Xác nhận xóa"`, `cancelLabel="Thôi"`, `loading` while pending.
- Error: an `err` paragraph in the body, and the dialog stays open.
- Success: close, invalidate `['challenges']`, then `onDeleted()`, which returns to the list.

**Cancel dialog:** `ConfirmDialog` with:
- `title="Hủy challenge này?"`;
- body `Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.`;
- `confirmLabel="Xác nhận hủy"`, `cancelLabel="Thôi"`.
- Error as for delete. Success: close and invalidate `['challenges']`.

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

### Exercise rows and header pills (added at FB-11, stakeholder's request)
On the challenge page each exercise row puts the section under the name and the dose (`2x30s`) never wraps (`.challenge-ex*` classes in `app.css`; mirrored in the prototype and the demo). The type pill and the `Đã hủy` pill sit side by side in one `div.row` of the header. UI rule, recorded in `docs/ui-spec.md` at the close: a value with its unit never wraps.

### Seed and trial data

None. The trial seed already has every state the e2e needs, reached through the real functions:
- upcoming `… – Không bỏ buổi` with 7 participants;
- running `Core 30 ngày`, `Chăm chỉ 30 ngày` and `Thử thách 23 ngày`;
- ended `… – Squat 3.000`.

A cancel in the e2e goes through `cancel_challenge`. Trial state lives in memory (`localDb.ts:14`), so a reload re-seeds and no seed version rule is needed. The prototype's seed `ver` stays 14 (no sample-data change).

## Module map

Wave 1 runs in parallel; each later wave starts once the cards it needs are merged.

| FB | Lane | Files (only these) | Imitate | Needs |
|---|---|---|---|---|
| FB-1 | [db] | create `supabase/migrations/20261128002600_edit_challenge.sql`; create `supabase/tests/edit-challenge-core.test.ts` (FB-7, FB-8 and FB-9 add `edit-challenge-edit.test.ts`, `edit-challenge-versions.test.ts`, `edit-challenge-cancelled.test.ts`) | `20261128002200_challenge_checkin_grid.sql`; `supabase/tests/vice-lead.test.ts` (its `challenge()` and `beforePhoto()` helpers) | — |
| FB-2 | [ui] | edit `shared/api/types.ts`, `shared/api/supabaseApi.ts`, `shared/api/local/localApi.ts`, `test/fakeApi.ts`, `shared/labels.ts`; create `features/community/challengeState.ts`, `features/community/challengeState.test.ts`, `shared/labels.test.ts` (new) | `createChallenge` and `leaveChallenge` in both APIs; `packages/domain/src/format.test.ts` for pure tests | — |
| FB-3 | [proto] | `prototype/index.html`, `demo/index.html` (generated), the `prototype/chakra/` build output | `formChallenge()` and `vChallenge()` in `prototype/index.html` | — |
| FB-4 | [ui] | create `features/community/ChallengeEditForm.tsx`, `features/community/challengePatch.ts`, `features/community/challenge-edit-form.test.tsx`, `features/community/challengePatch.test.ts` (FB-10 adds `ChallengeLeadControls.tsx` and `challenge-lead-controls.test.tsx`) | `ChallengeForm` (`Challenges.tsx:236-306`); `ConfirmDialog` use in `shared/PhotoParts.tsx` | FB-2 |
| FB-5 | [db] | create `supabase/tests/edit-challenge-invariants.test.ts` | the FB-1 test files in `supabase/tests/` | FB-1 |
| FB-6 | [ui] | edit `features/community/Challenges.tsx`; create `features/community/challenge-cancelled.test.tsx` (FB-11 mounts the controls in `Challenges.tsx` and adds `apps/web/e2e/challenge-edit.spec.ts`) | `features/community/checkin-grid.test.tsx`; the test `challenge: join Core 30 ngày with a before photo, then check in` in `e2e/journeys.spec.ts` with `openAs` and `tab` from `e2e/helpers.ts` | FB-2, FB-4 (and FB-1 for e2e) |

All web paths are under `apps/web/src/` unless shown in full. The final split is 11 cards (see `fb/` and `tasks.md`): w1 FB-1, FB-2, FB-3 · w2 FB-4, FB-5, FB-6, FB-7, FB-8, FB-9 · w3 FB-10 · w4 FB-11.

**Test file mocks and exports the rendered tree reads:**
- `challenge-lead-controls.test.tsx` (renders `ChallengeLeadControls`; `challenge-edit-form.test.tsx` renders `ChallengeEditForm` with the same mocks inside `renderWithQuery`):
  - mock `../../shared/api` as `{ get api() { return h.api; } }`;
  - nothing else imports `trial` or `configured` in this tree (`useMe`, `roles`, `labels`, `ConfirmDialog`, `Select`, `ActionButton`, `Panel`).
  - `api` methods read: `me`, `today`, `exercises`, `lessons`, `updateChallenge`, `deleteChallenge`, `cancelChallenge`.
  - Users: `fakeApi(phi)`, `fakeApi(dong)` and `fakeApi()` (Leo) from `test/fakeApi.ts`.
- `challenge-cancelled.test.tsx` (renders `<Challenges open={id} onOpen={vi.fn()} />` and `<Challenges open={null} … />`):
  - same mock;
  - `api` methods read: `me`, `today`, `challenges`, `roster`, `challengeRanking`, `challengeDays`, `lessons`, `challengeParticipantPhotos`, `photoUrl`, `exercises`.

## Test strategy

Each test is named after its scenario; each file starts with `// spec: challenges (<requirements>) — change edit-challenge`. Commands:
- `npm test -w @calis/db -- tests/edit-challenge-core.test.ts` (and `-edit`, `-versions`, `-cancelled`)
- `npm test -w @calis/db -- tests/edit-challenge-invariants.test.ts`
- `npm test -w @calis/web -- src/features/community/<file>`
- `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-edit.spec.ts`

**Database, `edit-challenge-*.test.ts` (FB-1, FB-7, FB-8, FB-9)**, with `setToday` for the dates. Day turns are simulated by `setToday` between opening (reading the version) and saving.
- Who edits: Member edit is refused by the database · Member delete is refused by the database · Vice lead edits a challenge (database half: Đông's save is stored).
- Upcoming: Change every field before anyone joins · Change days with participants keeps them joined · Database refuses a new type with participants · Type unlocks when the only participant left (database half: a type change succeeds after Leo left) · Database refuses a wrong consistency target on edit.
- Changed fields: Name-only save on a running progress challenge · Unchanged locked field sent with its saved value · Database refuses a blank name.
- Start day: Database refuses a start day in the past · Moving the start to today starts the challenge (database half: `log_challenge` accepts a check-in).
- Running: Rename a running challenge · Database refuses a new end day on a running challenge · Database refuses a new penalty on a running challenge.
- Ended: Database refuses renaming an ended challenge.
- Delete: Database refuses deleting a running challenge · Deleting a commit challenge keeps before photos private (Leo, the leader and Đông read the `photos` row; Becky cannot; the album is checked with `public.album()`).
- After the challenge changed: Challenge starts while the form is open · Name-only save after the start is kept · Challenge ends while the form is open · Challenge deleted while the form is open · Second delete of the same challenge · Someone joins while the type is being changed · Member joins a deleted challenge (database half: P0002).
- Edited by someone else: Second save of the same field is refused · Second save of a different field is refused · Reopening the form shows the new version and saves · Member activity does not block a save · Same editor saves again after their own save · Retry after a failed request saves (the same save sent twice with the old version: the second is a no-op success) · Cancelled check comes before the edited check.
- Delete and cancel: Delete after another editor's save goes ahead · Cancel after another editor's save goes ahead.
- Notifications: Editing and deleting notify nobody · Cancelling notifies nobody (`notification_queue` and `feed_events` unchanged).
- Cancel: Member cancel is refused by the database · Database refuses cancelling an upcoming challenge · Database refuses cancelling an ended challenge (database half) · Vice lead cancels a running challenge.
- Frozen: Member who had not joined cannot join a cancelled challenge (database half) · Database refuses a check-in on a cancelled challenge · Database refuses leaving a cancelled challenge · Database refuses an after photo on a cancelled challenge · Database refuses editing a cancelled challenge · Database refuses deleting a cancelled challenge.
- Data and shares: Grid and ranking stay after cancelling (database half: `challenge_days` states, ranking rows) · Total challenge keeps its logged values · Ranking stops at the cancel day.
- While others act: Check-in before the cancel is kept · Cancelling twice · Cancelled challenge past its end day gives the cancelled text.
- Penalty: No penalty after the original end day · Cancelled challenge penalises nobody · Below minimum at the end (kept: `commit_progress` unchanged for a challenge that is not cancelled).
- Older app (database half: the raised message contains `not running` and the old commit read is empty): Older app check-in on a cancelled challenge · Older app leave on a cancelled challenge · Older app after photo on a cancelled challenge. The old mapper's text is checked in `labels.test.ts`.

**Pure (FB-2)**
- `challengeState.test.ts` covers `challengeStatus` and `leadActions` for upcoming, running, ended, cancelled and cancelled past the end, titled after the requirements "Cancelled challenge in the list and on its page" and "Cancelled challenge after its end day".
- `labels.test.ts` checks every new mapping. `this challenge was cancelled and is not running` must give `Challenge đã hủy nên không thay đổi được nữa.` in the new mapper and still contain `not running` (test "Older app check-in on a cancelled challenge").
- Pure (FB-4), `challengePatch.test.ts`: "Name-only save on a running progress challenge" (only `name` is in the patch) · "Change every field before anyone joins" (type change clears `minRate` and `lessonId`) · "Form refuses a blank name" · "Form refuses a start day in the past" · "Edit form refuses a wrong consistency target" · "Edit form refuses an end before the start" (`draftValid`).

**Component (FB-4 `challenge-edit-form.test.tsx`, FB-10 `challenge-lead-controls.test.tsx`)**
- Leader opens the edit form with saved values · Edit form shows the exercise and the team target · Vice lead edits a challenge · Member sees no edit or delete.
- Type is locked once someone joined · Type unlocks when the only participant left · Edit form refuses a wrong consistency target · Edit form refuses an end before the start · Form refuses a blank name · Form refuses a start day in the past.
- Running form shows only name, description and reward · Running challenge has no delete · Ended challenge shows no edit or delete · Upcoming challenge offers delete, not cancel · Member sees no cancel.
- Delete confirmation names the participants · Delete confirmation with nobody joined · Thôi keeps the challenge · Cancel confirmation says data is kept · Thôi keeps the challenge running.
- Second save of the same field is refused (rejected with the database message; the form keeps "Không bỏ buổi B") · Edit form open when the challenge is cancelled · Hủy drops the changes.

**Component (FB-6, `challenge-cancelled.test.tsx`)**
- Cancelled challenge page has no actions · Member who had not joined cannot join a cancelled challenge · Participant page of a cancelled commit challenge · Participant who had reached the minimum before the cancel · Non-participant page of a cancelled challenge.
- Commitment photos stay visible to the leader · New app shows no penalty for a cancelled challenge · Check-in after the cancel is refused (log rejected; text shown) · Open page of a deleted challenge shows the list.

**E2e (FB-11, `e2e/challenge-edit.spec.ts`, trial mode, Phi Le via `openAs(page, 'Phi Le', …)`)**
- Confirmed delete removes the challenge for everyone (then `openAs(page, 'Leo')` after a reload).
- Leader cancels a running challenge (`Core 30 ngày`, the page shows `Đã hủy`).
- Cancelled challenge folds with the ended ones.
- Moving the start to today starts the challenge.
- Another tab drops the changes · Reload drops the changes.
- Layout: the edit form and both dialogs at 320px and 390px show no horizontal scroll (same check as `e2e/layout.spec.ts`).

**Manual checks**
- **M1 · True concurrency** (PGlite has one connection). On calis-dev, two `psql` sessions with `begin`:
  - (a) a join holding its FOR SHARE while `update_challenge` changes the type: the update waits, then refuses `members have joined…`;
  - (b) a delete holding FOR UPDATE while a join runs: the join waits, then gets `challenge not found`;
  - (c) a check-in and a cancel the same way;
  - (d) two cancels.
- **M2 · Older iOS build** (TestFlight build made before this change, against calis-dev). On a cancelled commit challenge the progress block and `Check-in hôm nay` are gone. On a cancelled consistency challenge, `Check-in hôm nay` and `Rời challenge` show `Challenge chưa bắt đầu hoặc đã kết thúc.` Nothing crashes, and the grid shows no unlabelled cell.
- **M3 · Kept before photo on real storage.** After deleting an upcoming commit challenge on calis-dev, the leader's signed URL of Leo's before photo still opens and Becky's does not (storage policy `000900:18-20`).

### Invariants

`I<n>` property tests live in `edit-challenge-invariants.test.ts` (FB-5), one `it('I<n>: <sentence>')` each, sharing one generator.
- **Generator:** a seeded loop in Vitest with `mulberry32(20261229)`. Each test runs 25 sequences of 12 events on one `setupGroup()` database, with a fresh challenge per sequence (random type, start in 0–3 days, 3–8 days long; Đông appointed vice lead).
- **Events:** advance the day (0–2 days) · join by Leo or Becky (with or without a before photo) · leave · check-in or logged value · edit by Phi Le or Đông with a random patch and either the current or a stale version · a double tap (the previous event again) · delete · cancel.
- Refusals are expected and caught. After every event the invariants are checked with `g.db.admin`. On failure the test throws the seed, the sequence index and the event list as JSON.
- Per-test timeout: 120 s (the machine is often loaded).

| I | Rule | Events that interleave |
|---|---|---|
| I1 | A participant of a commit challenge always has a before photo. | join, type change, double tap |
| I2 | Once a challenge has started, its type, dates, minimum rate, penalty, targets, lesson and exercise never change. | edit (stale or fresh), midnight, cancel |
| I3 | A cancelled challenge never changes again: its row, members and entries stay as they were at the cancel. | check-in, join, leave, edit, delete, second cancel, midnight |
| I4 | Nobody in a cancelled challenge is penalised, and its ranking and progress stay the same as days pass. | midnight after the cancel, past the end day |
| I5 | Every entry lies between the start day and the end day, and never after the cancel day. | edit of dates, check-in, cancel, midnight |
| I6 | The version grows by one with each saved edit and never otherwise, and a save sent with an older version that would change something is never stored. | edit by two editors, join, check-in, cancel, double tap |
| I7 | A deleted challenge leaves no members and no entries, and its before photos remain. | join with a photo, delete, double tap |

Truly simultaneous transactions behind I1, I3 and I6 are M1.

## Defect found in review: a rejoin lost the before photo (FB-12)

Found by dev-1 by reading the code while writing the I1 property test (FB-5): the generator never reached the sequence and I1 stayed green on 002600, so FB-12 also makes the generator reach it (I1 red before, green after). Leo joins an upcoming non-commit challenge (no photo) and leaves; nobody active is left, so the leader changes the type to `commit` (the lock is open, D4); Leo joins again with a before photo. `join_challenge` checked the photo but its `on conflict … do update set left_at = null` never stored it, so Leo was a commit participant with no before photo (I1 broken). It became reachable with this change, because the type can now change. Fix: migration `20261128002700_rejoin_before_photo.sql` re-creates `join_challenge`; the conflict branch also sets `before_photo = case when c.type = 'commit' then excluded.before_photo else challenge_members.before_photo end`, and keeps `where left_at is not null`. Other columns after leave, type change and rejoin: `baseline` is set only by the first logged value of a running challenge (an upcoming challenge has none), `joined_at` is only informational, `after_photo` is deliberately not reset (leave and rejoin while a non-commit challenge runs keep the member's data today), and no `challenge_entries` row can exist for an upcoming challenge (`log_challenge` needs the start day). `002600` is already on calis-dev and is not edited.

## Risks / Trade-offs

- [Two editors: the second save is refused even for another field, which annoys the person whose save is refused] → The stakeholder chose this (Q3 (b)). The text tells them to reopen, and the form keeps their input to copy.
- [An older iOS build keeps `Check-in hôm nay` on a cancelled consistency challenge] → It is refused with a text that build knows (D6). Commit challenges hide the block entirely (D5). Shipping a new build ends the gap (M2).
- [The kept before photo stays forever and its owner cannot delete it] → Accepted (Q2 (a)). It is unreachable from every screen; M3 checks the storage side.
- [Lock order or a long-held lock] → Every function locks the challenge first and the member row second. All bodies are short.
- [Per-field normalisation differs between the client and the database, so a save trips the started rule] → Both follow the create normalisation (D3). The database half of "Unchanged locked field sent with its saved value" and the `challengePatch` tests pin it down.
- [The edit form repeats the create fields (D7)] → Accepted for parallel work; a later change may merge them.

## Migration Plan

**Safe before the new web.** The old web and old iOS builds run against the new schema for minutes (web deploy) or weeks (iOS):
- Every change is additive. The new columns have defaults and nullable values, and old clients select named columns, so they never see them.
- Every replaced function keeps its signature, return shape and messages for a challenge that is not cancelled. The new locks change nothing observable.
- No challenge becomes cancelled, edited or deleted until a new client calls the new functions, so in the window between `db push` and the web deploy nothing behaves differently.
- `create_challenge` is untouched.

**Order:**
1. `supabase db push --dry-run`, then `supabase db push` on calis-dev; run M1 and M3 there.
2. After the stakeholder agrees: `supabase db push --remote=ofhttmwfnhuoyytzirlq --dry-run`, then the push to calis-prod.
3. Push `main` (Cloudflare Pages deploys the web).
4. M2 on the installed iOS build; a new iOS build later.

PostgREST reloads its schema cache on DDL. If `update_challenge` answers 404 right after the push, run `notify pgrst, 'reload schema'`.

**Rollback:** a new migration that re-creates the seven replaced functions from their earlier versions (named in the Contract table) and drops `update_challenge`, `delete_challenge`, `cancel_challenge`, `challenge_commit_progress`, `lock_challenge` and `refuse_cancelled`. The columns stay; they are harmless. A challenge already cancelled would then read as running again, so a rollback after the first cancel needs the stakeholder.

## Open Questions

None. GATE 1 settled Q1–Q8 and Q-C1; Q3 is (b), designed in D2.
