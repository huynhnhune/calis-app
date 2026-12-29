# FB-2 · Client API, error texts and challenge state helpers
Dev: dev-2 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 2.1–2.4 · Depends on: none
## Goal
Add the new API methods, the new `Challenge` fields, the Vietnamese error mappings and the pure `challengeState` helpers, so that later UI cards compile against a fixed contract.
## Scenarios (test names, exact)
This card owns no spec scenario by itself; its tests prove the contract the scenario cards stand on. Tests are named as follows (exact):
- `challengeState.test.ts`: describe `Cancelled challenge in the list and on its page` with tests `challengeStatus: upcoming is soon`, `challengeStatus: running is live`, `challengeStatus: ended is done`, `challengeStatus: cancelled is done even before its end day`, `challengeStatus: cancelled past its end day is done`, `leadActions: upcoming offers edit upcoming and delete`, `leadActions: running offers edit running and cancel`, `leadActions: ended offers nothing`, `leadActions: cancelled offers nothing`, `leadActions: cancelled past its end day offers nothing`; describe `Cancelled challenge after its end day` with `isCancelled is true only with a cancel day`.
- `labels.test.ts`: describe `errorText` with one test per new mapping, titled `errorText: <english key> gives <vietnamese>` for the 12 lines in the Contract, plus `Older app check-in on a cancelled challenge (mapper): the cancelled message keeps "not running"` (asserts that `this challenge was cancelled and is not running` gives `Challenge đã hủy nên không thay đổi được nữa.` in the new mapper and `.includes('not running')`), and `errorText: existing mappings are unchanged` (spot-check `only the leader can do this` → `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`, `not running` → `Challenge chưa bắt đầu hoặc đã kết thúc.`, `target in whole days` → `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.`).
- Header lines: `// spec: challenges (Cancelled challenge in the list and on its page, Cancelled challenge after its end day, Older app and a cancelled challenge) — change edit-challenge`.
## Contract (copied from design.md, only what this FB needs)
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
## Files
Create: `apps/web/src/features/community/challengeState.ts`, `apps/web/src/features/community/challengeState.test.ts`, `apps/web/src/shared/labels.test.ts` · Edit: `apps/web/src/shared/api/types.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/shared/api/local/localApi.ts`, `apps/web/src/test/fakeApi.ts`, `apps/web/src/shared/labels.ts` · Touch nothing else (`Challenges.tsx` belongs to FB-6).
## Pattern to follow
`createChallenge` and `leaveChallenge` in `supabaseApi.ts` and `local/localApi.ts` (one rpc line each; the local file runs the same SQL in PGlite, its `challenges()` is a raw query: add `exercise_id`, `cancelled_on`, `version` to its select and map them the same way). `packages/domain/src/format.test.ts` for the style of a pure test.
## Test setup
- `labels.test.ts` imports `errorText` from `./labels`; no mocks.
- `challengeState.test.ts` imports from `./challengeState`; no mocks, no DOM.
- `fakeApi.ts` must stay a complete `Api` (the type check proves it): add `updateChallenge`, `deleteChallenge`, `cancelChallenge` exactly as the Contract says.
- Existing fixtures that build `Challenge` objects must keep compiling (the new fields are optional).
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-2 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Write `challengeState.test.ts` and `labels.test.ts` with the tests named above. Run them: they fail (the module and mappings are missing). Commit: `test(FB-2): challenge state helpers and error texts`
2. Implement: types, both APIs (note the commit progress call becomes `rpc('challenge_commit_progress', …)` in both), `fakeApi.ts`, `labels.ts` (the 12 lines go first in `errorText`, before the `cannot change the leader's level or days` line, in the order given), `challengeState.ts`. Run the two test files until green, then `npm run typecheck`. Commit: `feat(FB-2): challenge API, error texts and state helpers`
Note: the local API calls `challenge_commit_progress`, `update_challenge`, `delete_challenge`, `cancel_challenge`, which exist only after FB-1 is merged; web unit tests use the fake API, so they do not need FB-1. Do not run the e2e on this branch.
## Commands
Test: `npm test -w @calis/web -- src/features/community/challengeState.test.ts src/shared/labels.test.ts` · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] Both test files pass; every test title is as listed above.
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only the 3 created and 5 edited files named in Files.
- [ ] In `labels.ts` the 12 new lines are the first lines of `errorText`, in the Contract's order; the older lines are unchanged (`git diff` shows only additions there).
- [ ] `npm run typecheck` is green.
- [ ] `challengeStatus` of a cancelled challenge is `'done'` whatever the dates; `leadActions` returns the exact objects in the Contract.
## Rules that apply
- Errors are mapped by the first matching key; the new keys must not shadow each other (Q7 texts are final).
- No business rule in the client: `leadActions` only decides which buttons show; the database decides what is allowed.
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
