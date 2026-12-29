# FB-4 · Edit form and patch helper
Dev: dev-2 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 4.1–4.4 · Depends on: FB-2
## Goal
Build the pure `challengePatch` helper and the `ChallengeEditForm` component (upcoming and running modes) with their tests.
## Scenarios (test names, exact)
- **Leader opens the edit form with saved values** (specs/challenges/spec.md) · new
  - **GIVEN** the upcoming seeded challenge "… – Không bỏ buổi" is a consistency challenge with the target 26 that starts in 7 days
  - **WHEN** Phi Le opens it and taps `Sửa challenge`
  - **THEN** the form `Sửa challenge` shows the name "… – Không bỏ buổi", the type `Chăm chỉ (số ngày)`, its start and end days and `Mục tiêu (số ngày)` 26
- **Edit form shows the exercise and the team target** (specs/challenges/spec.md) · new
  - **GIVEN** "Squat tháng 1" is a total challenge with the exercise Squat, `Mục tiêu (tổng rep)` 500 and `Mục tiêu cả nhóm` 3000 that starts in 5 days
  - **WHEN** Phi Le taps `Sửa challenge`
  - **THEN** the form shows `Bài tập` Squat, `Mục tiêu (tổng rep)` 500 and `Mục tiêu cả nhóm` 3000
- **Type is locked once someone joined** (specs/challenges/spec.md) · new
  - **GIVEN** "… – Không bỏ buổi" starts in 7 days and 7 members have joined
  - **WHEN** Phi Le opens `Sửa challenge`
  - **THEN** the type select is disabled and `Đã có người tham gia nên không đổi được loại challenge.` is shown
- **Type unlocks when the only participant left** (specs/challenges/spec.md) · new
  - **GIVEN** a consistency challenge starts in 5 days, Leo joined it and then left
  - **WHEN** Phi Le opens `Sửa challenge`
  - **THEN** the type select can be changed
- **Edit form refuses a wrong consistency target** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
  - **WHEN** `Mục tiêu (số ngày)` is empty, 0 or 2.5
  - **THEN** `Lưu thay đổi` cannot be tapped
- **Edit form refuses an end before the start** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
  - **WHEN** the end day is set before the start day
  - **THEN** `Lưu thay đổi` cannot be tapped
- **Form refuses a blank name** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le is editing "Core 30 ngày"
  - **WHEN** the name is empty or only spaces
  - **THEN** `Lưu thay đổi` cannot be tapped
- **Form refuses a start day in the past** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
  - **WHEN** he sets the start day to yesterday
  - **THEN** `Lưu thay đổi` cannot be tapped
- **Running form shows only name, description and reward** (specs/challenges/spec.md) · new
  - **GIVEN** "Core 30 ngày" is running
  - **WHEN** Phi Le taps `Sửa challenge`
  - **THEN** the form shows only `Tên challenge`, `Mô tả` and `Phần thưởng`, and `Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.`
- **Second save of the same field is refused** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le and Đông, the vice lead, both opened `Sửa challenge` on "… – Không bỏ buổi"
  - **WHEN** Đông saves the name "Không bỏ buổi A" and then Phi Le saves the name "Không bỏ buổi B"
  - **THEN** Phi Le sees `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`, his form keeps "Không bỏ buổi B" and the challenge is named "Không bỏ buổi A"
- **Edit form open when the challenge is cancelled** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le has `Sửa challenge` open on "Core 30 ngày" and Đông, the vice lead, cancels it
  - **WHEN** Phi Le saves a new name
  - **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown, the form keeps his input and the name is unchanged
- **Hủy drops the changes** (specs/challenges/spec.md) · new
  - **GIVEN** Phi Le changed the name in `Sửa challenge` on "… – Không bỏ buổi" without saving
  - **WHEN** he taps `Hủy`
  - **THEN** the form closes and the challenge page shows "… – Không bỏ buổi"

Supporting pure tests in `challengePatch.test.ts` (extra tests, not owned scenarios; titles exact): `Name-only save on a running progress challenge (patch): only name is in the patch` · `Change every field before anyone joins (patch): a type change clears minRate and lessonId` · `Form refuses a blank name (draftValid)` · `Form refuses a start day in the past (draftValid)` · `Edit form refuses a wrong consistency target (draftValid)` · `Edit form refuses an end before the start (draftValid)` · `Unchanged locked field sent with its saved value (patch): an unchanged field is not in the patch`.

Notes: "Edit form open when the challenge is cancelled" and "Second save of the same field is refused" are tested by making `api.updateChallenge` reject with `new Error('this challenge was cancelled and is not running')` / `new Error('this challenge was changed by someone else')` and checking the Vietnamese text in `role="alert"`, the kept input (`Không bỏ buổi B` still in the name field) and that `api.updateChallenge` was called once and the cache was not invalidated (`api.challenges` not called again).
## Contract (copied from design.md, only what this FB needs)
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
## Files
Create: `apps/web/src/features/community/challengePatch.ts`, `apps/web/src/features/community/challengePatch.test.ts`, `apps/web/src/features/community/ChallengeEditForm.tsx`, `apps/web/src/features/community/challenge-edit-form.test.tsx` · Edit: nothing · Touch nothing else (`Challenges.tsx` is FB-6 and FB-11; `ChallengeLeadControls.tsx` is FB-10). Export `ChallengeEditForm({ c, mode, onClose })` exactly with that props shape, because FB-10 imports it.
If `challengePatch.ts` needs a type from FB-2, import it from `../../shared/api/types` (`Challenge`, `ChallengeType`, `ChallengePatch`) and `EditMode` from `./challengeState`.
## Pattern to follow
`ChallengeForm` in `apps/web/src/features/community/Challenges.tsx` (copy its fields, labels, order and the validity expression; it is the only place the create form lives, and you must NOT edit it). `Panel`, `Select` (`../../shared/ui/Select`), `ActionButton`, Chakra `Input` and `Textarea` as imported at the top of `Challenges.tsx`. Tests: `apps/web/src/features/community/checkin-grid.test.tsx` (mock of `../../shared/api`, `renderWithQuery`, `userEvent`).
## Test setup
- `challenge-edit-form.test.tsx` renders `<ChallengeEditForm c={…} mode="upcoming" onClose={fn} />` with `renderWithQuery` from `../../test/render`.
- Mock exactly as in `checkin-grid.test.tsx`: `const h = vi.hoisted(() => ({ api: null as unknown as Api })); vi.mock('../../shared/api', () => ({ get api() { return h.api; } })); beforeEach(() => { h.api = fakeApi(phi); });` (`fakeApi`, `phi`, `dong` from `../../test/fakeApi`). Nothing else imports `trial` or `configured` in this tree.
- `api` methods the tree reads: `today` (fake default `2026-11-26`), `exercises`, `lessons`, `updateChallenge`, `challenges`. Set `vi.mocked(h.api.exercises).mockResolvedValue([{ id: 'squat', name: 'Squat' }, …])` for the exercise scenario (check the `Exercise` type in `shared/api/types.ts`).
- Build the challenge fixture like `core()` in `checkin-grid.test.tsx`, with the new optional fields `exerciseId`, `cancelledOn`, `version`.
- Seeded names in scenarios ("… – Không bỏ buổi") are just fixture names; use `name: 'Tháng 1 – Không bỏ buổi'`.
- Test file headers: `// spec: challenges (Who edits and deletes challenges, Editing an upcoming challenge, Only changed fields count, New start day not in the past, Editing a running challenge, Edited by someone else since the form opened, Cancelling while others act, Unsaved challenge edits) — change edit-challenge` and for the pure file `// spec: challenges (Only changed fields count, Editing an upcoming challenge, New start day not in the past) — change edit-challenge`.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-4 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `challengePatch.test.ts` and `challenge-edit-form.test.tsx` with the tests named above. Run both: they fail (modules missing). Commit: `test(FB-4): edit form and patch`
2. Implement `challengePatch.ts` first (run its test until green), then `ChallengeEditForm.tsx` (run its test until green). Then `npm run typecheck`. Commit: `feat(FB-4): edit form and patch helper`
## Commands
Test: `npm test -w @calis/web -- src/features/community/challengePatch.test.ts src/features/community/challenge-edit-form.test.tsx` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Both test files pass; titles are exactly as listed (12 owned scenarios + the 7 supporting pure tests).
- [ ] The form is a `Panel` named `Sửa challenge` (`getByRole('region', { name: 'Sửa challenge' })` or the role the existing create form's `Panel` gives; check the create form's test) containing `<h3>Sửa challenge</h3>`, buttons `Lưu thay đổi` and `Hủy`.
- [ ] Upcoming mode: fields in the create form's order and with its labels (`Tên challenge`, `Loại`, `Bắt đầu`, `Kết thúc`, `Tỉ lệ tối thiểu (%)`, `Giáo án của challenge`, `Hình phạt`, `Bài tập`, `Mục tiêu (tổng rep)`, `Mục tiêu cả nhóm`, `Mục tiêu (số ngày)`, `Mô tả`, `Phần thưởng`) filled from the saved challenge; `Bắt đầu` has `min` = today; with `participants > 0` the `Loại` select is disabled and `Đã có người tham gia nên không đổi được loại challenge.` follows it.
- [ ] Running mode: only `Tên challenge`, `Mô tả`, `Phần thưởng` plus `Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.`; no `Loại`, no dates.
- [ ] `Lưu thay đổi` is disabled when `draftValid` is false and while saving; an empty patch closes the form with no call; the call is `api.updateChallenge(c.id, c.version ?? 0, patch)` with only changed fields.
- [ ] On error: `<p className="err" role="alert">` with `errorText`, input kept, no invalidation of `['challenges']`. On success: `setQueryData` for the challenge, invalidate `['challenges']`, `onClose()`. `Hủy` calls `onClose` and invalidates `['challenges']`.
- [ ] Browser, visual and layout acceptance is done in FB-11 (this form is mounted there); this card has no new CSS and uses existing classes only (`card editor`, `field`, `row`, `btn pri`, `btn`, `err`, `small muted`).
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the 4 created files; `npm run typecheck` is green.
## Rules that apply
- The form sends only changed fields; the database judges the rest (D3). No business rule beyond the create form's checks and the start-day check.
- Unsaved input lives only in component state (Q4 (a)).
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
