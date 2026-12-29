# FB-3 · Create form, leave dialog and the end-to-end checks
Dev: dev-2 · QE: qe-2 · Wave: 2 · Lane: [ui][e2e] · Tasks: 3.1–3.4 · Depends on: FB-2 (imports `CHALLENGE_TYPE_NAME`, `targetAboveDays`; the CSS)
## Goal
Use the shared helpers in the create form (type name, target line, save button), give `Rời challenge` its confirm dialog, and prove the layout and the journeys end to end.
## Scenarios (test names, exact)
- **Create form refuses a target above the days** (specs/challenges/spec.md) · new
  - **GIVEN** the leader picks `Chăm chỉ (số ngày)` in the create form with a start and an end 31 days apart, both included
  - **WHEN** `Mục tiêu (số ngày)` is 32
  - **THEN** `Tạo challenge` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (31 ngày).` is shown
- **Rời challenge asks first** (specs/challenges/spec.md) · new
  - **GIVEN** Leo has joined the running "Chăm chỉ 30 ngày"
  - **WHEN** Leo taps `Rời challenge`
  - **THEN** the dialog `Rời challenge này?` shows the body sentence with `Thôi` and `Xác nhận rời`, and Leo is still a participant
- **Thôi keeps the participation** (specs/challenges/spec.md) · new
  - **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
  - **WHEN** Leo taps `Thôi`
  - **THEN** the dialog closes, Leo is still a participant and `Rời challenge` is shown
- **Double tap on Xác nhận rời sends one request** (specs/challenges/spec.md) · new
  - **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
  - **WHEN** Leo taps `Xác nhận rời` twice quickly
  - **THEN** one leave request is sent and the join section is shown
- **Leave error stays in the dialog** (specs/challenges/spec.md) · new
  - **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo and the challenge was cancelled meanwhile
  - **WHEN** Leo taps `Xác nhận rời`
  - **THEN** the dialog stays open with `Challenge đã hủy nên không thay đổi được nữa.` and Leo is still a participant
- **Leaving a consistency challenge hides the grid** (specs/challenges/spec.md) · changed existing test (exact name kept)
  - **GIVEN** Leo has joined a running consistency challenge
  - **WHEN** Leo taps `Rời challenge` and `Xác nhận rời`
  - **THEN** no check-in grid is shown and the join section is shown

Notes:
- "Leaving a consistency challenge hides the grid" already has a test in `checkin-grid.test.tsx` (around line 250; it taps `Rời challenge` and expects the leave at once): change it to tap `Rời challenge`, then `Xác nhận rời` in the dialog, then expect `leaveChallenge` called with `'cons'`, no grid and the join section. Keep its name.
- The other 5 scenarios are in `challenge-polish.test.tsx`. "Leave error stays in the dialog": `api.leaveChallenge` rejects with `new Error('this challenge was cancelled and is not running')`; the dialog stays open with `Challenge đã hủy nên không thay đổi được nữa.` in `role="alert"`. "Double tap": `userEvent.dblClick` or two clicks on `Xác nhận rời`; `leaveChallenge` is called once.
- Extra tests (titles exact): `Commit type reads Cam kết (ảnh trước/sau) (create form)` (the create form's select offers it, no option has the old text), `Create form allows a target equal to the days`, `Leave dialog shows the body sentence` (the exact sentence of the spec).
- Extra e2e tests in `apps/web/e2e/challenge-polish.spec.ts` (titles exact): `Layout: create form date inputs show the whole year at 320 and 390px`, `Layout: a 300-character name does not scroll the list or the page sideways`, `Layout: 10 thành viên stays on one line at 320px`, `A participant leaves Chăm chỉ 30 ngày after confirming` (view as the seeded participant Đông: `Rời challenge` → dialog → `Xác nhận rời` → the join section shows).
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

### D5. The leave dialog follows `ChallengeLeadControls`
- A ref guards the confirm button against double taps, as at `ChallengeLeadControls.tsx:32-36`.
- Its own mutation shows its error inside the dialog.
- `Thôi` closes the dialog and resets the mutation.
- The leave no longer reports into the card's shared `error` line.
## Files
Edit: `apps/web/src/features/community/Challenges.tsx`, `apps/web/src/features/community/checkin-grid.test.tsx` · Create: `apps/web/src/features/community/challenge-polish.test.tsx`, `apps/web/e2e/challenge-polish.spec.ts` · Touch nothing else (`app.css` and `ChallengeEditForm.tsx` are FB-2's, already merged). Changes in `Challenges.tsx`: drop the local `TYPE_NAME` and map `CHALLENGE_TYPE_NAME` in the create form's select; `valid` adds `!targetAboveDays(...)`; the `.err` line under `Mục tiêu (số ngày)`; `className="row date-row"` on the dates row; the leave dialog; imports `useRef`, `ConfirmDialog`.
## Pattern to follow
`ChallengeLeadControls.tsx` (the dialog, the ref guard, `remove.reset()` on close) and its test `challenge-lead-controls.test.tsx` (double click, error in the dialog); `e2e/challenge-edit.spec.ts` for the helpers (`viewAs`, `openChallenge`) and the layout measuring; `e2e/layout.spec.ts` for the overflow check.
## Test setup
- `challenge-polish.test.tsx` renders `<Challenges open={id} onOpen={vi.fn()} />` (and `open={null}` for the create form) with `renderWithQuery` from `../../test/render`. Mock `../../shared/api` exactly as `checkin-grid.test.tsx` does (`h.api`, `fakeApi`); `api` methods read: `me`, `today`, `challenges`, `roster`, `challengeRanking`, `challengeDays`, `lessons`, `exercises`, `challengeParticipantPhotos`, `photoUrl`, `leaveChallenge`, `createChallenge`. Users: `fakeApi(phi)` for the create form, `fakeApi()` (Leo) for leaving.
- The consistency fixture is the one in `checkin-grid.test.tsx` (`cons`, joined, running). For the create form open the list as the leader and tap `+ Tạo challenge`, choose `Chăm chỉ (số ngày)`, fill the dates 31 days apart (`2026-12-01`, `2026-12-31`) and the target 32.
- Headers: `// spec: challenges (Consistency target within the challenge's days, Leaving asks first, Grid on commit and consistency challenges) — change challenge-polish`; the e2e file: same style as `challenge-edit.spec.ts`.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/challenge-polish/FB-3 change/challenge-polish` (agent worktrees start from `origin/main`; the branch MUST start from `change/challenge-polish`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(challenge-polish)` commits.
1. Write the tests named above (change the `checkin-grid.test.tsx` test, write `challenge-polish.test.tsx` and `e2e/challenge-polish.spec.ts`). Run the unit files: the new tests fail. For the e2e layout tests prove RED first: with the FB-2 CSS rules temporarily removed from `app.css` (do NOT commit this), run `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-polish.spec.ts` and see the three layout tests fail with the measured numbers; restore `app.css` with `git checkout -- apps/web/src/shared/styles/app.css`. Commit: `test(FB-3): leave dialog, target limit and layout checks`
2. Implement in `Challenges.tsx`. Run the unit files until green, then the e2e spec (green with the CSS), then `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-edit.spec.ts` once (regression), then `npm run typecheck`. Commit: `feat(FB-3): leave asks first, create form target limit`
Every e2e journey that leaves a challenge must confirm in the dialog: at this commit no e2e journey clicks `Rời challenge` (`grep -rn "Rời" apps/web/e2e` finds only the visibility check in `challenge-edit.spec.ts`), so nothing else changes; re-run the grep and tell the TL if it finds more.
Playwright times out when the Mac is busy: `--workers=1`, and rerun a timeout alone; it is not a verdict. The e2e command starts its own servers on 5179, 5183 and 5181: run one e2e command at a time.
## Commands
Test: `npm test -w @calis/web -- src/features/community/challenge-polish.test.tsx src/features/community/checkin-grid.test.tsx` · E2E: `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-polish.spec.ts` · Regression: `npm run e2e -w @calis/web -- --workers=1 e2e/challenge-edit.spec.ts` and `npm test -w @calis/web -- src/features/community/challenge-edit-form.test.tsx src/features/community/challenge-lead-controls.test.tsx` · Type check: `npm run typecheck` · Lint: none (no linter)
## Reach
Leo (member): `/?as=Leo#group` → tab `Challenge` → a challenge he has joined → `Rời challenge`. Phi Le (leader): `/?as=Phi%20Le#group` → tab `Challenge` → `+ Tạo challenge`. The seeded participant of `Chăm chỉ 30 ngày` is Đông (`/?as=Đông#group`).
## Acceptance (QE checks each line)
- [ ] `challenge-polish.test.tsx` has the 5 owned scenarios and the 3 extra tests; the changed test in `checkin-grid.test.tsx` keeps its name; `challenge-polish.spec.ts` has the 4 extra e2e tests; all pass.
- [ ] Create form: with the target above the days `Tạo challenge` is disabled and `Mục tiêu không được lớn hơn số ngày của challenge (31 ngày).` is shown; equal to the days it is enabled; the commit type reads `Cam kết (ảnh trước/sau)`.
- [ ] Leave dialog: title `Rời challenge này?`; body `Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.`; buttons `Thôi` and `Xác nhận rời`; a double tap sends one request; an error stays in the dialog (`role="alert"`) and no longer shows in the card's shared error line.
- [ ] Layout acceptance (QE opens the screens in trial mode: `npm run dev:local -w @calis/web -- --port <free port> --strictPort --bypass-lock`, in the background, stopped by task, never `pkill`; fresh browser context; signed in as Phi Le: `/?as=Phi%20Le#group`). Screenshots at 320, 360, 375 and 390 px, light and dark, are OPENED and compared with the sentence of the spec; each report line says what was seen. With the CSS in place: create-form dates stacked at 320 px (about 254 px each), side by side from 360 px with the whole year visible; a 300-character name leaves the list and the page without sideways scroll; `10 thành viên` on one line at 320 px; the leave dialog and the create form have no horizontal overflow at 320, 360, 375 and 390 px, and the dialog buttons are at least 48 px tall.
- [ ] The three layout e2e tests were red with the CSS removed (QE re-checks by removing the rules temporarily and restoring them; tree clean afterwards).
- [ ] `git diff --stat change/challenge-polish...HEAD` lists only `Challenges.tsx`, `checkin-grid.test.tsx`, `challenge-polish.test.tsx` and `challenge-polish.spec.ts`; `npm run typecheck` is green.
## Rules that apply
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO. Each test file starts with its `// spec:` header.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what neighbouring files already have (a one-line `/** */` on an exported function is fine).
- Before adding a CSS class name, `grep -rn "<name>" apps/web/src prototype/index.html`: it must find nothing (`date-row` and `group-cover-count` were checked on 2026-12-29).
- A layout check measures the rendered box (`getBoundingClientRect`, `scrollWidth`) and is seen RED before the fix; a screenshot is opened and compared with the sentence of the spec, and says whether a value is cut inside a date or select field.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
- Trial state survives a reload inside one browser context (checked 2026-12-29): do not assume a reload re-seeds; a fresh seed needs a new context. A dev server on another port needs `--bypass-lock`.

