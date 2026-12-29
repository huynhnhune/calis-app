# Design: challenge-polish

## Context

See proposal.md and `specs/challenges/spec.md`. `edit-challenge` is live: migrations `20261128002600_edit_challenge.sql` and `20261128002700_rejoin_before_photo.sql` are in production and are never edited.

The latest bodies:
- `create_challenge(p jsonb)` is `20261128002200_challenge_checkin_grid.sql:26-41`.
- `update_challenge(p_id uuid, p_version int, p jsonb)` is `20261128002600_edit_challenge.sql:32-117`, with its grants at `:137-138`.

### Layout facts

Measured on 2026-12-29 in trial mode (port 5194, Chromium through Playwright, signed in as Phi Le, scripts in the session scratchpad):

| Fact | 320 px | 390 px |
|---|---|---|
| Date input width in the create form (`.row > label.field.grow`, 8 px gap) | 123 px; the value reads `30/12/20` (year cut) | 158 px; `30/12/2026` whole |
| Intrinsic width of a date input (`width:auto`, 16 px font, 10 px padding) | 175 px | 175 px |
| `.group-cover-bar` inner width | 286 px | 356 px |
| Its children: avatar stack, `span.grow` (`10 thành viên`), `Thêm ảnh` | 126 + 27 + 85 px; the count wraps to 4 lines (`thà / nh`) because `overflow-wrap: break-word` lets a word break | 126 + 97 + 85 px, one line |
| Text width of `10 thành viên` | 97 px | 97 px |
| A 300-character name without spaces: `.ch-n` in the list | 3773 px wide; the page scrolls 3589 px sideways | 3519 px sideways |
| The same name: `.screen-head h2` on the page | scrollWidth 6053 px; the page scrolls 5749 px sideways | 5679 px sideways |

With the CSS of D3 injected, measured the same way:
- the dates stack, each 254 px wide, at 320 px, and sit side by side at 158 px each at 390 px (row 324 px = 158 + 8 + 158);
- `10 thành viên` stays on one line and `Thêm ảnh` moves to a second line at 320 px;
- `.ch-n` shrinks to 151 px (320) and 221 px (390), the `h2` to the card width, and the document overflow is 0 at both widths.

Where the name appears: the list row (`.ch-n`), the page title (`.screen-head h2`), the `aria-label` of the page's article, and the edit form's name input (an input scrolls inside itself).
- The dialogs have fixed titles and never show the name (`ChallengeLeadControls.tsx:52-61`, and the new leave dialog).
- The feed's challenge sentence has no name (`labels.ts`, `challenge_rank`: `lên hạng N trong challenge`).
- No notification kind carries a challenge.

So the two CSS rules on `.ch-n` and `.screen-head h2` cover every place.

## Goals / Non-Goals

**Goals:** the five approved items, in four cards with disjoint files. The migration is safe while older clients run.

**Non-Goals:**
- No table constraint for the target rule (D1).
- No change to existing rows, to `leave_challenge`, or to any other function.
- No seed change.

## Decisions

### D1. The target rule lives in both functions, not in a table constraint
A check constraint `type <> 'consistency' or target <= end_day - start_day + 1` would fail on existing rows whose target is larger. Added `not valid`, it would still be checked on every later `update` of such a row, including a name-only edit, which the stakeholder wants to keep ("Challenge đã có sẵn không bị thay đổi").
- **`create_challenge`:** checks every consistency challenge.
- **`update_challenge`:** checks only when `type`, `target`, `start_day` or `end_day` is among the changed fields. A running challenge refuses those changes earlier (step "started"), so an older running challenge can always be renamed.
- **Rejected:** a trigger. It hides the rule from the two functions that already own every other challenge rule.

**Amendment (2026-12-29, Team Lead; the spec sentence is unchanged):** the edit form applies the rule on the same triggers as the database. `challengePatch.ts` exports `draftTargetError(opened, d)` and `draftValid(d, mode, today, opened)` takes the opened draft as a required parameter, so an older challenge with a larger target can be renamed in the form too. The create form uses `targetAboveDays` directly.

### D2. One database message, unknown to older mappers on purpose
`a consistency target cannot be more than the days of the challenge` (P0001).
- The new `errorText` maps it to `Mục tiêu không được lớn hơn số ngày của challenge.`
- It contains none of the keys an older client maps (`target in whole days`, `not running`, `has ended`, `reason`, `before photo`, `only the leader`, `expired`, …). An older client therefore shows its generic `Có lỗi xảy ra, thử lại sau nhé.` rather than a wrong reason, and nothing is saved.

### D3. Layout fixes are CSS plus two class names
- **Dates:** the two date fields get a row class `date-row` whose fields take `flex: 1 1 158px`, the width measured to show the whole year. Below 324 px of row width they stack full width; at 390 px and up they stay side by side.
  - Rejected: smaller padding or font. The 16 px font keeps iOS from zooming, and 10 px padding is the app's input rule.
- **Member count:** the count gets `group-cover-count` (`flex: 1 0 auto; white-space: nowrap`) and the bar wraps. At 320 px `Thêm ảnh` moves to a second line instead of the count breaking.
  - Rejected: fewer avatars. That changes what the header says.
- **Long names:** `.ch-n` and `.screen-head h2` get `overflow-wrap: anywhere`, and `.ch-n` gets `min-width: 0` inside its flex row.
- Every new class name was checked with `grep` in `apps/web/src` and `prototype/index.html`: `date-row` and `group-cover-count` do not exist yet.

### D4. One source for the type names: `CHALLENGE_TYPE_NAME` in `challengeState.ts`
`features/community/challengeState.ts` is already the pure module both forms import. `Challenges.tsx:21` and `ChallengeEditForm.tsx:14` drop their copies. `TYPE_SHORT` (the page pill, `Challenges.tsx:25`) stays where it is: it has other texts and one user.

### D5. The leave dialog follows `ChallengeLeadControls`
- A ref guards the confirm button against double taps, as at `ChallengeLeadControls.tsx:32-36`.
- Its own mutation shows its error inside the dialog.
- `Thôi` closes the dialog and resets the mutation.
- The leave no longer reports into the card's shared `error` line.

## Contract

### Database: new migration `supabase/migrations/20261128002800_challenge_target_within_days.sql`

Header: `-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-polish: a consistency target may not exceed the challenge's days.`

1. `create or replace function public.create_challenge(p jsonb) returns uuid`: the body of `20261128002200_challenge_checkin_grid.sql:26-41`, unchanged, plus one check right after the whole-days check:
   ```sql
   if t = 'consistency' and tg > (p->>'end_day')::date - (p->>'start_day')::date + 1 then
     raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
   end if;
   ```
2. `create or replace function public.update_challenge(p_id uuid, p_version int, p jsonb) returns int`: the body of `20261128002600_edit_challenge.sql:32-117`, unchanged, plus one check right after the `target in whole days` check (`:93-96`):
   ```sql
   if ('type' = any(changed) or 'target' = any(changed) or 'start_day' = any(changed) or 'end_day' = any(changed))
      and n.type = 'consistency' and n.target > n.end_day - n.start_day + 1 then
     raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
   end if;
   ```
3. No `grant` or `revoke`: `create or replace` keeps the grants of both functions (`update_challenge`: `002600:137-138`; `create_challenge`: the default). No other function, table or policy changes.

Safe to apply before the new web, and with older clients running:
- Both signatures and return types are unchanged.
- A request the old rule accepted is refused only when its consistency target exceeds its days.

### Client

`apps/web/src/features/community/challengeState.ts` gains:

```ts
export const CHALLENGE_TYPE_NAME: Record<ChallengeType, string> = {
  commit: 'Cam kết (ảnh trước/sau)', total: 'Tổng số rep', progress: 'Tiến bộ (%)', consistency: 'Chăm chỉ (số ngày)',
};
/** Days from start to end, both included; null when a day is missing or the end is before the start. */
export function daysInclusive(startDay: string, endDay: string): number | null;
/** The line under `Mục tiêu (số ngày)` when a consistency target is above the days; null otherwise. */
export function targetAboveDays(type: ChallengeType, target: string, startDay: string, endDay: string): string | null;
```

- `daysInclusive`: `(Date.parse(endDay) - Date.parse(startDay)) / 86_400_000 + 1`. ISO dates parse as UTC midnight, so the result is exact.
- `targetAboveDays` returns `Mục tiêu không được lớn hơn số ngày của challenge (${n} ngày).` when `type === 'consistency'`, `n = daysInclusive(...)` is not null, and `Number(target) > n`.

`challengePatch.ts` (amended by the Team Lead on 2026-12-29; the spec sentence is unchanged): on edit the form applies the target rule only when the type, the target, the start or the end differs from the opened challenge, as the database does (D1), so an older challenge with a larger target can still be renamed.
```ts
export function draftTargetError(opened: ChallengeDraft, d: ChallengeDraft): string | null;
export function draftValid(d: ChallengeDraft, mode: EditMode, today: string, opened: ChallengeDraft): boolean;
```
- `draftTargetError(opened, d)` returns `targetAboveDays(d.type, d.target, d.startDay, d.endDay)` when `d.type`, `d.target`, `d.startDay` or `d.endDay` differs from `opened`'s, otherwise `null`.
- `draftValid` upcoming mode: add `&& !draftTargetError(opened, d)`. `opened` is a required parameter (the draft the form opened with, `draftOf(opened challenge)`); `ChallengeEditForm` passes its frozen opened draft. Running mode ignores it.
- `targetAboveDays` is unchanged; the create form uses it directly.

`Challenges.tsx` `ChallengeForm`: `valid` (`:266`) adds the same condition with `f`.

`shared/labels.ts` `errorText`: add after the line testing `'minimum rate must be'`:
```ts
if (m.includes('cannot be more than the days')) return 'Mục tiêu không được lớn hơn số ngày của challenge.';
```

### Markup

**Both forms:**
- The date row `<div className="row">` holding `Bắt đầu` and `Kết thúc` becomes `<div className="row date-row">` (`Challenges.tsx:274`, `ChallengeEditForm.tsx:62`). The `field grow` labels stay as they are.
- Each type select maps `CHALLENGE_TYPE_NAME`.
- Under the `Mục tiêu (số ngày)` label, inside the same `d.type === 'consistency'` / `f.type === 'consistency'` block:
  ```tsx
  {targetAboveDays(f.type, f.target, f.startDay, f.endDay) && <p className="err">{targetAboveDays(f.type, f.target, f.startDay, f.endDay)}</p>}
  ```
  Store the result in a const first; `.err` is `app.css:25`. The edit form shows `draftTargetError(opened, d)` in place of `targetAboveDays(...)` (an unchanged older target shows no line).

**`GroupScreen.tsx:78`:** `<span className="grow small muted">` becomes `<span className="group-cover-count small muted">`.

**`Challenges.tsx` `ChallengeCard`, leave:** replace the `leave` mutation (`:96`) and the `Rời challenge` button (`:166-167`):

```tsx
const [leaving, setLeaving] = useState(false);
const leaveOnce = useRef(false);
const leave = useMutation({ mutationFn: () => api.leaveChallenge(c.id),
  onSuccess: () => { setLeaving(false); return qc.invalidateQueries({ queryKey: ['challenges'] }); } });
const confirmLeave = () => {
  if (leaveOnce.current) return;
  leaveOnce.current = true;
  leave.mutate(undefined, { onSettled: () => { leaveOnce.current = false; } });
};
const closeLeave = () => { setLeaving(false); leave.reset(); };
…
{c.joined && !ended && !cancelled && !commit && <ActionButton className="btn" onClick={() => setLeaving(true)}>Rời challenge</ActionButton>}
{leaving && <ConfirmDialog title="Rời challenge này?" onClose={closeLeave} onConfirm={confirmLeave}
  loading={leave.isPending} confirmLabel="Xác nhận rời" cancelLabel="Thôi">
  <p>Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.</p>
  {leave.error && <p className="err" role="alert">{errorText(leave.error)}</p>}
</ConfirmDialog>}
```

Imports gained: `useRef` from `react`, and `ConfirmDialog` from `'../../shared/ui/ConfirmDialog'`.

### CSS (`apps/web/src/shared/styles/app.css`)

- Line 134: `.group-cover-bar` gains `flex-wrap: wrap;`.
- Add after line 134: `.group-cover-count { flex: 1 0 auto; white-space: nowrap; }`
- Line 145: `.ch-n` gains `overflow-wrap: anywhere; min-width: 0;`.
- Line 19, after `.screen-head`: add `.screen-head h2 { overflow-wrap: anywhere; }`
- Add after line 22 (`.row`): `.date-row > .field { flex: 1 1 158px; }`

### Prototype (`prototype/index.html`)

- **Type names:** the create form's `cf-type` options (the line with `<select id="cf-type">`) and the edit form's `typeOpts` (`const typeOpts=`) read `Cam kết (ảnh trước/sau)` for commit. The other prototype type names stay as they are.
- **Date rows:** the `cf-start`/`cf-end` and `ef-start`/`ef-end` labels sit in a `div` with class `row date-row`. Add the CSS rule of D3.
- **Member count, long names:** the same CSS rules for the prototype's `.ch-n` and its cover bar counterpart, found by the text `thành viên` near the group cover. The cover bar markup gets `group-cover-count` if it uses a flex row.
- **Target line:** the same line under the consistency target, on `input` events.
- **Leave dialog:** `Rời challenge` (the `data-act="joinc"` button when joined) opens the same dialog the prototype uses for `Hủy challenge`, with the leave texts.
- **Seed:** no change; `ver` stays.
- **Rebuild:** `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`, then `npm run visual:compare -w @calis/web -- --workers=1`.

### Older iPhone client (build 2)

It keeps working:
- Every function it calls has the same signature and result. The layout and text changes reach it only with a new build.
- Its `Rời challenge` still leaves at once, without the dialog.
- A consistency target above the days, sent from its create form (or edit form, if it has one), is refused. It shows its generic `Có lỗi xảy ra, thử lại sau nhé.` (D2), and nothing is saved.

## Module map

| FB | Lane | Files (only these) | Imitate | Needs |
|---|---|---|---|---|
| FB-1 | [db] | create `supabase/migrations/20261128002800_challenge_target_within_days.sql`; create `supabase/tests/challenge-polish.test.ts`; edit `supabase/tests/edit-challenge-invariants.test.ts` (function `create`: the consistency target becomes `Math.min(2 + Math.floor(r.rnd() * 4), end - start + 1)`, one `rnd()` call as before, so every seeded sequence stays the same) | `supabase/tests/edit-challenge-edit.test.ts` | — |
| FB-2 | [ui] | edit `features/community/challengeState.ts`, `features/community/challengePatch.ts`, `features/community/ChallengeEditForm.tsx`, `features/community/GroupScreen.tsx`, `shared/labels.ts`, `shared/styles/app.css`; tests `features/community/challengeState.test.ts`, `features/community/challengePatch.test.ts`, `features/community/challenge-edit-form.test.tsx`, `shared/labels.test.ts` | the `minimum rate must be` line in `labels.ts`; the test `Edit form refuses an end before the start` in `challenge-edit-form.test.tsx` | — |
| FB-3 | [ui][e2e] | edit `features/community/Challenges.tsx`, `features/community/checkin-grid.test.tsx` (test `Leaving a consistency challenge hides the grid`: click `Xác nhận rời` in the dialog after `Rời challenge`); create `features/community/challenge-polish.test.tsx`, `apps/web/e2e/challenge-polish.spec.ts` | `ChallengeLeadControls.tsx` (dialog and ref guard); `challenge-lead-controls.test.tsx`; `e2e/challenge-edit.spec.ts` | FB-2 (imports `CHALLENGE_TYPE_NAME`, `targetAboveDays`; CSS) |
| FB-4 | [proto] | `prototype/index.html`, `demo/index.html` (generated), the Chakra prototype build | the prototype's `Hủy challenge` dialog | — |

Web paths are under `apps/web/src/`. Waves: 1 = FB-1, FB-2, FB-4 · 2 = FB-3.

**Test mocks** (both web test files): mock `../../shared/api` as `{ get api() { return h.api; } }` with `fakeApi(...)` from `test/fakeApi.ts`.
- `challenge-polish.test.tsx` renders `<Challenges open={…} onOpen={vi.fn()} />`. It reads `me`, `today`, `challenges`, `roster`, `challengeRanking`, `challengeDays`, `lessons`, `exercises`, `challengeParticipantPhotos`, `photoUrl`, `leaveChallenge`, `createChallenge`.
- Nothing in either tree imports `trial` or `configured`.

## Test strategy

Each test is named after its scenario and carries the file's `// spec:` header.

| Scenario | Layer · file (card) |
|---|---|
| Target equal to the days is allowed | database · `challenge-polish.test.ts` (FB-1) |
| Database refuses a target above the days (create and edit) | database · `challenge-polish.test.ts` (FB-1) |
| Older challenge with a larger target keeps it (row inserted with `g.db.admin` as an existing row, then `update_challenge` with a name only, as Phi Le) | database · `challenge-polish.test.ts` (FB-1) |
| Edit form refuses a shorter end below the target | component · `challenge-edit-form.test.tsx`; pure · `challengePatch.test.ts` (FB-2) |
| Commit type reads Cam kết (ảnh trước/sau) | component · `challenge-edit-form.test.tsx` (FB-2) and `challenge-polish.test.tsx` (FB-3) |
| Create form refuses a target above the days | component · `challenge-polish.test.tsx` (FB-3) |
| Rời challenge asks first · Thôi keeps the participation · Double tap on Xác nhận rời sends one request · Leave error stays in the dialog | component · `challenge-polish.test.tsx` (FB-3) |
| Leaving a consistency challenge hides the grid (MODIFIED) | component · `checkin-grid.test.tsx` (FB-3) |

- **Pure tests (FB-2):** `targetAboveDays` and `daysInclusive` in `challengeState.test.ts`, titled after the requirement "Consistency target within the challenge's days". The new mapping in `labels.test.ts`, also asserting that the message contains none of the old mapper's keys listed in D2.
- **Layout (FB-3, `e2e/challenge-polish.spec.ts`, trial mode, `--workers=1`), at 320 and 390 px as Phi Le:**
  - the create form's date inputs are at least 158 px wide;
  - after creating a challenge named with 300 `X`, `document.documentElement.scrollWidth - clientWidth` is 0 on the list and on the page;
  - the `group-cover-count` text spans one line (its client rects share one `top`).
- **Commands:**
  - `npm test -w @calis/db -- tests/challenge-polish.test.ts tests/edit-challenge-invariants.test.ts`
  - `npm test -w @calis/web -- src/features/community src/shared/labels.test.ts`
  - `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-polish.spec.ts`
- **Invariants:** none new. The change adds one refusal to two functions and no new writer. The existing I1–I7 keep running with the generator fixed (FB-1).
- **Manual check M1:** on an iPhone build made before this change, a leave still works at once, and a target above the days shows the generic error with nothing saved.

## Risks / Trade-offs

- [At exactly 390 px the two date fields fill the row to the pixel; a sub-pixel rounding could stack them] → Stacked, they still show the whole year. Acceptable.
- [At 320 px `Thêm ảnh` sits on its own line under the avatars] → It is the leader's button only; members see one line.
- [An older client gets a generic error for the new refusal] → D2; nothing is saved, and the new web and the next iPhone build name the reason.

## Migration Plan

1. Apply on calis-dev (`supabase db push --dry-run`, then push).
2. With the stakeholder's agreement: calis-prod (`--remote=ofhttmwfnhuoyytzirlq`, dry run first), then push `main`.

Safe in either order relative to the web deploy (Contract › Database).

**Rollback:** a new migration that re-creates both functions from `002200:26-41` and `002600:32-117`.

## Open Questions

None.
