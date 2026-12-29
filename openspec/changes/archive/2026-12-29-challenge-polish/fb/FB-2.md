# FB-2 · Edit form, type name, labels and the layout CSS
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 2.1–2.4 · Depends on: none
## Goal
Add the shared helpers and the error text, make the edit form refuse a target above the days and read the shorter commit type name, and add the layout CSS (date row, member count, long names).
## Scenarios (test names, exact)
- **Edit form refuses a shorter end below the target** (specs/challenges/spec.md) · new
  - **GIVEN** an upcoming consistency challenge runs 31 days with the target 26
  - **WHEN** Phi Le sets its end so it runs 20 days in `Sửa challenge`
  - **THEN** `Lưu thay đổi` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).` is shown
- **Commit type reads Cam kết (ảnh trước/sau)** (specs/challenges/spec.md) · new
  - **WHEN** the leader opens the create form or `Sửa challenge` on an upcoming challenge nobody has joined
  - **THEN** the type select offers `Cam kết (ảnh trước/sau)` and no option reads `Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)`

Notes:
- "Commit type reads Cam kết (ảnh trước/sau)": in this card, the EDIT form (`Sửa challenge` on an upcoming challenge nobody joined): the select offers `Cam kết (ảnh trước/sau)` and no option reads `Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)`. The create-form half is FB-3's extra test `Commit type reads Cam kết (ảnh trước/sau) (create form)`.
- Extra pure tests (not owned scenarios; titles exact), in `challengeState.test.ts`, describe `Consistency target within the challenge's days`: `daysInclusive counts both ends`, `daysInclusive is null for a missing or reversed day`, `targetAboveDays is null when equal`, `targetAboveDays names the days when above`, `targetAboveDays ignores other types`; in `challengePatch.test.ts`: `draftValid refuses a consistency target above the days`, `draftValid allows a target equal to the days`; in the describe `Consistency target within the challenge's days (older challenge)`: `draftValid keeps an older target above the days when only the name changes`, `draftValid refuses when the type changes alone and the target stays above the days`, `draftValid refuses when the target changes alone and stays above the days`, `draftValid refuses when the start changes alone and the target stays above the days`, `draftValid refuses when the end changes alone and the target stays above the days` and `draftValid allows a changed target that fits the days` (they drive `draftTargetError` through `draftValid`; it has no test of its own); in `labels.test.ts`: `errorText: cannot be more than the days gives Mục tiêu không được lớn hơn số ngày của challenge.` and `errorText: the new message contains none of the old mapper keys` (asserts `includes` is false for each of `target in whole days`, `not running`, `has ended`, `reason`, `before photo`, `only the leader`, `expired`).
## Contract (copied from design.md, only what this FB needs)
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

### D3. Layout fixes are CSS plus two class names
- **Dates:** the two date fields get a row class `date-row` whose fields take `flex: 1 1 158px`, the width measured to show the whole year. Below 324 px of row width they stack full width; at 390 px and up they stay side by side.
  - Rejected: smaller padding or font. The 16 px font keeps iOS from zooming, and 10 px padding is the app's input rule.
- **Member count:** the count gets `group-cover-count` (`flex: 1 0 auto; white-space: nowrap`) and the bar wraps. At 320 px `Thêm ảnh` moves to a second line instead of the count breaking.
  - Rejected: fewer avatars. That changes what the header says.
- **Long names:** `.ch-n` and `.screen-head h2` get `overflow-wrap: anywhere`, and `.ch-n` gets `min-width: 0` inside its flex row.
- Every new class name was checked with `grep` in `apps/web/src` and `prototype/index.html`: `date-row` and `group-cover-count` do not exist yet.

### D4. One source for the type names: `CHALLENGE_TYPE_NAME` in `challengeState.ts`
`features/community/challengeState.ts` is already the pure module both forms import. `Challenges.tsx:21` and `ChallengeEditForm.tsx:14` drop their copies. `TYPE_SHORT` (the page pill, `Challenges.tsx:25`) stays where it is: it has other texts and one user.
Extra test (titles exact, not an owned scenario) in `challenge-edit-form.test.tsx`: `Older challenge with a larger target keeps it (upcoming)`: an upcoming consistency challenge of 30 days with target 35; renaming it only shows no `Mục tiêu không được lớn hơn số ngày của challenge (30 ngày).` line, keeps `Lưu thay đổi` enabled, and saving sends `{ name: 'Tên mới' }` only. The shortened-end case is covered by `draftValid refuses when the end changes alone and the target stays above the days`.
## Files
Edit: `apps/web/src/features/community/challengeState.ts`, `apps/web/src/features/community/challengePatch.ts`, `apps/web/src/features/community/ChallengeEditForm.tsx`, `apps/web/src/features/community/GroupScreen.tsx`, `apps/web/src/shared/labels.ts`, `apps/web/src/shared/styles/app.css`, and the tests `apps/web/src/features/community/challengeState.test.ts`, `apps/web/src/features/community/challengePatch.test.ts`, `apps/web/src/features/community/challenge-edit-form.test.tsx`, `apps/web/src/shared/labels.test.ts` · Touch nothing else (`Challenges.tsx` is FB-3: do NOT remove its `TYPE_NAME` copy; the two copies coexist until FB-3 merges).
## Pattern to follow
The `minimum rate must be` line in `labels.ts`; the test `Edit form refuses an end before the start` in `challenge-edit-form.test.tsx`; `.row` and `.group-cover-bar` in `app.css`.
## Test setup
- `challenge-edit-form.test.tsx` already mocks `../../shared/api` and renders `ChallengeEditForm`; reuse its fixtures (an upcoming consistency challenge 31 days with target 26: `startDay: '2026-12-03'`, `endDay: '2027-01-02'`; today is `2026-11-26`). Set the end so it runs 20 days (`2026-12-22`) with `fireEvent.change` or `userEvent` as the neighbouring test does.
- Headers: add to each edited test file's existing `// spec:` header the requirements `Consistency target within the challenge's days` and `Commit type name` (`— change challenge-polish`), as one extra header line if the file has one.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/challenge-polish/FB-2 change/challenge-polish` (agent worktrees start from `origin/main`; the branch MUST start from `change/challenge-polish`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(challenge-polish)` commits.
1. Write the tests named above. Run the four files: the new tests fail. Commit: `test(FB-2): target within the days and commit type name`
2. Implement: `challengeState.ts` (`CHALLENGE_TYPE_NAME`, `daysInclusive`, `targetAboveDays`), `challengePatch.ts` (`draftValid`), `ChallengeEditForm.tsx` (import `CHALLENGE_TYPE_NAME`, drop the local `TYPE_NAME`, `date-row`, the `.err` line under the target), `GroupScreen.tsx` (`group-cover-count`), `labels.ts`, `app.css` (the five rules of the Contract). Run the four test files until green, then `npm run typecheck`. Commit: `feat(FB-2): target limit in the edit form, shorter commit name, layout CSS`
## Commands
Test: `npm test -w @calis/web -- src/features/community/challengeState.test.ts src/features/community/challengePatch.test.ts src/features/community/challenge-edit-form.test.tsx src/shared/labels.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Reach
Phi Le, start page `/?as=Phi%20Le#group` → tab `Challenge` → the row `… – Không bỏ buổi` → `Sửa challenge`. The group header (`10 thành viên`) is on the same tab.
## Acceptance (QE checks each line)
- [ ] The four test files pass; the 2 owned scenarios and the extra tests are titled exactly as above.
- [ ] `git diff --stat change/challenge-polish...HEAD` lists only the 6 edited source files and the 4 tests; `npm run typecheck` is green.
- [ ] `grep -rn "date-row\|group-cover-count" apps/web/src` shows each name once in CSS and once in markup; `app.css` has the five rules of the Contract (`.group-cover-bar` wraps; `.group-cover-count`; `.ch-n` `overflow-wrap: anywhere; min-width: 0`; `.screen-head h2` `overflow-wrap: anywhere`; `.date-row > .field` `flex: 1 1 158px`).
- [ ] In the edit form with the end set to 20 days and target 26: `Lưu thay đổi` is disabled and `Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).` is shown; with the target 20 it is enabled.
- [ ] Layout acceptance (QE opens the screens in trial mode: `npm run dev:local -w @calis/web -- --port <free port> --strictPort --bypass-lock`, in the background, stopped by task, never `pkill`; fresh browser context; signed in as Phi Le: `/?as=Phi%20Le#group`). Screenshots at 320, 360, 375 and 390 px, light and dark, are OPENED and compared with the sentence of the spec; each report line says what was seen. At 320 px: the two date inputs of the edit form are stacked, each about 254 px wide, and the value shows the whole year (`30/12/2026`); at 360, 375 and 390 px they sit side by side and each is at least 158 px wide with the whole year visible; the type select shows `Cam kết (ảnh trước/sau)` whole at 320 and 360 px (not cut); on the group tab `10 thành viên` is on one line at 320 px (its client rects share one `top`) and `Thêm ảnh` may sit on a second line; no horizontal overflow (`scrollWidth - clientWidth` is 0). A 300-character name without spaces (rename a challenge to it in the form, then open the list and the page): `.ch-n` is about 151 px wide at 320 px and the document does not scroll sideways, and the page title wraps. The QE records each measured number.
- [ ] Measured red first: with the CSS rules removed (temporary edit, restored) the date inputs at 320 px read about 123 px and the long name overflows; QE reports both numbers.
## Rules that apply
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO. Each test file starts with its `// spec:` header.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what neighbouring files already have (a one-line `/** */` on an exported function is fine).
- Before adding a CSS class name, `grep -rn "<name>" apps/web/src prototype/index.html`: it must find nothing (`date-row` and `group-cover-count` were checked on 2026-12-29).
- A layout check measures the rendered box (`getBoundingClientRect`, `scrollWidth`) and is seen RED before the fix; a screenshot is opened and compared with the sentence of the spec, and says whether a value is cut inside a date or select field.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
- Trial state survives a reload inside one browser context (checked 2026-12-29): do not assume a reload re-seeds; a fresh seed needs a new context. A dev server on another port needs `--bypass-lock`.

