# FB-2 · Editor: empty start, asks before closing or copying, units, moves
Dev: dev-3 · QE: qe-2 · Wave: 2 · Lane: [ui] (apps/web) · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: FB-1 (merged into `change/simplify-workout-assignment`; create your worktree branch from it after the merge)

## Goal
Change the Giao bài editor as `design.md` says: a new workout starts empty; closing and copying ask first; rows show units, mark wrong numbers and move up and down; resting levels are marked.

## Scenarios (test names, exact)
Write one test per scenario below, named with the scenario name (new tests) or rewrite the existing test named in `design.md` › Test strategy › Scenario → test (rewrites keep their old name unless the table says otherwise; put the scenario name in the `// spec:` comment above). Read that table and the list "Existing tests that rewrite because a new workout is empty" first.
- The editor says the target rests (specs/workout-assignment/spec.md)
- Personal workout for a member who rests today (specs/workout-assignment/spec.md)
- A resting level is marked before it is picked (specs/workout-assignment/spec.md)
- Tapping a day in the plan (specs/workout-assignment/spec.md)
- A level's new workout starts empty (specs/workout-assignment/spec.md)
- A personal new workout starts empty (specs/workout-assignment/spec.md)
- Copying says where it came from (specs/workout-assignment/spec.md)
- A lesson chosen in the library (specs/workout-assignment/spec.md)
- An empty workout cannot be assigned (specs/workout-assignment/spec.md)
- Closing a new workout not assigned (specs/workout-assignment/spec.md)
- Closing changes not saved (specs/workout-assignment/spec.md)
- Closing an untouched workout (specs/workout-assignment/spec.md)
- Copying over rows changed by hand (specs/workout-assignment/spec.md)
- Copying over an earlier copy (specs/workout-assignment/spec.md)
- A row counted in reps (specs/workout-assignment/spec.md)
- A timed row (specs/workout-assignment/spec.md)
- A combo row (specs/workout-assignment/spec.md)
- A wrong number is pointed at (specs/workout-assignment/spec.md)
- Moving a row up (specs/workout-assignment/spec.md)
- The ends of the list (specs/workout-assignment/spec.md)
- A moved row is an unsaved change (specs/workout-assignment/spec.md)

Also rewrite every test in the "Existing tests that rewrite" list under `assign.test.tsx` (19) so it passes with an empty start (pick an exercise or copy `today-mid` first, as the list says). Rewrite the `// spec:` header at the top of `assign.test.tsx`: drop "A new workout starts from the last one"; list the four new requirements and the changed scenarios. Unchanged scenarios ("Whole level rests", "Looking at a day", "The day's targets", "Everyone rests") keep their existing tests.

## Contract (copied from design.md)
Domain helpers from FB-1, imported from `@calis/domain`: `unitWords`, `isCount`, `rowProblem`, `canMoveRow`, `moveRow`.

Editor state in `AssignPanel` (`AssignScreen.tsx`):
```ts
type Row = ItemInput & { key: number };
type Draft = {
  target: string;               // 'level:mid' | 'member:<uuid>'
  dates: string[];
  rows: Row[];                  // order shown = order sent
  note: string;
  editing: Dated | null;
  source: string | null;        // shown as `Đang dùng {source}, sửa nếu cần.`; null until a copy or a lesson
  base: string;                 // work(draft) when the workout opened or was last copied; hand edits = work(draft) !== base
};
type Pending =
  | { kind: 'open'; next: Draft }
  | { kind: 'close' }
  | { kind: 'copy'; rows: Row[]; note: string; source: string };

const work = (rows: ItemInput[], note: string) => JSON.stringify([rows.map(itemInput), note.trim()]);
// snapshot(d) is unchanged. Row order is part of it, so a move is dirty.
const dirty = Boolean(draft) && snapshot(draft!) !== pristine;
const handEdited = Boolean(draft) && work(draft!.rows, draft!.note) !== draft!.base;
```
- `base` lives inside `Draft` (so the `kept` WeakMap carries it); `pending` stays out of `kept`. Every `Draft` built by `draftFor` sets `base = work(rows, note)` of what it opened with.
- `blankRow(section: Section = 'main'): Row` replaces `blankItem`: `{ section, exercise: null, combo: null, sets: 3, reps: 10, key: rowKey++ }`.
- `unitOf(row): Unit` = `row.combo ? 'round' : exercises.data?.find((x) => x.id === row.exercise)?.unit ?? 'rep'`.

Actions:
| Action | Rule |
|---|---|
| `draftFor(target, day)` (new) | `{ rows: [blankRow()], note: '', source: null, editing: null, base }`; delete `startFrom` |
| `draftFor(target, day, { editing })` | rows and note of that workout, `source: null` (unchanged) |
| `draftFor(target, day, { lesson })` | rows and note of the lesson, `source: 'giáo án {name}'` (unchanged) |
| `request(next)` / `replace(next)` | unchanged, except `replace` sets `pending = { kind: 'open', next }` when `dirty` |
| `requestClose()` (the `Hủy` button) | `dirty` → `pending = { kind: 'close' }`; else `close()` |
| `copy(rows, note, source)` (copy select) | `handEdited` → `pending = { kind: 'copy', rows, note, source }`; else `applyCopy` |
| `applyCopy(rows, note, source)` | `change({ rows, note, source, base: work(rows, note) })`; `pristine` is NOT reset |
| `moveRow(index, step)` | `change({ rows: moveRow(draft.rows, index, step) })`; only reachable when `canMoveRow` |
| `addRow()` | `change({ rows: [...rows, blankRow(rows.at(-1)?.section ?? 'main')] })` |
| Assign / save lesson | `items = rows.filter(exercise or combo).map(itemInput)`, in the order shown |

Copy sources keep today's labels: a lesson `giáo án {name}`; an earlier workout `bài của {targetName} · {dayLabel(day)}`.

Confirmations:
| `pending.kind` | Title | Body | Cancel (keeps work) | Confirm |
|---|---|---|---|---|
| `open`, `close` | `Bỏ thay đổi?` if `isEdit`, else `Bỏ bài đang soạn?` | `Thay đổi ở bài của {who} · {days} chưa lưu.` / `Bài cho {who} · {days} chưa giao.` | `Tiếp tục sửa` / `Tiếp tục soạn` | `Bỏ thay đổi` / `Bỏ bài này` → `open`: `show(next)`; `close`: `close()` |
| `copy` | `Chép đè bài đang soạn?` | `Bài tập và ghi chú đã sửa sẽ được thay bằng {source}.` | `Tiếp tục sửa` / `Tiếp tục soạn` | `Chép đè` → `applyCopy(...)` |

Cancel sets `pending = null` and leaves the draft, rows, note and days as they were. Closing never asks when `!dirty`; copying never asks when `!handEdited`.

Validation and blocker:
- Rows without an exercise or combo are ignored (not sent, not marked).
- For each picked row `rowProblem({ sets, reps, unit: unitOf(row) })`. The wrong input gets `aria-invalid="true"`; the row gets class `invalid`; all wrong rows are marked.
- `blocker`, first match wins:
  1. `draft.dates.length && !validDates.length` → `{who} nghỉ vào ngày đã chọn, chọn ngày khác.`
  2. `!draft.dates.length` → `Chọn ít nhất một ngày.`
  3. no picked row → `Chọn ít nhất một bài.`
  4. first wrong row, 1-based `n`, name = exercise name or combo `code` → `{name} ở dòng {n}: số {word} phải là số nguyên lớn hơn 0.` where `word` is `unitWords(unit).sets` for `'sets'` and `.reps` for `'reps'` (e.g. `Plank ở dòng 2: số giây phải là số nguyên lớn hơn 0.`)
- `validItems` (for `Lưu bài này thành giáo án`) = at least one picked row and no `rowProblem`.

UI:
- `Giao cho` level options read `Nhóm {level}{rest}{hasOne}`, `rest = ' · nghỉ'` when the roster of `draft.dates[0] ?? day` is loaded and nobody of that level trains that day; while loading, no level is marked. Member options unchanged.
- Source line `Đang dùng {source}, sửa nếu cần.` only when `source` is set.
- Field label becomes `Bài tập`. Each row (`.assign-exercise`, two-line grid): line 1 select `Bài tập n` (1fr) and `×` `Xóa dòng n` (44px); line 2 number input (44px) + unit word, second input (44px) + unit word (absent for a combo), then `↑` `↓` (44px each).
- Input aria-labels stay `Số hiệp` / `Số vòng` / `Số rep` / `Số giây`. Unit words: `<span className="unit small muted">`, 4px from their input; they change as soon as the exercise changes.
- Move buttons: `type="button"`, class `btn ghost`, text `↑` / `↓`, aria-labels `Chuyển dòng {n} lên` / `Chuyển dòng {n} xuống`, `disabled` when `!canMoveRow`; both disabled for a single row. No new icon.
- CSS: `.assign-exercise.invalid input[aria-invalid="true"] { border-color: var(--danger); }`. Line 2 must not wrap or overflow at 320, 360, 768, 1280px. If it overflows at 320, make the number inputs 40px wide (not the move buttons).
- Empty state: heading `Bài mới`, no source line, one blank row with `hiệp` / `rep`, ↑ ↓ disabled, `Giao bài` disabled with `Chọn ít nhất một bài.` under it.
- Test mock: add `{ id: 'wrist', name: 'Khởi động cổ tay', unit: 'rep' }` to the test's `exercises` for "Moving a row up".

## Files
Create: none · Edit: `apps/web/src/features/assignments/AssignScreen.tsx`, `apps/web/src/features/assignments/assign.test.tsx`, `apps/web/src/shared/styles/app.css` (only the `.assign-exercise` block, lines 224–229, and its new rules) · Touch nothing else.

## Pattern to follow
`AssignScreen.tsx` itself: the pending dialog at the end of `AssignPanel` (`ConfirmDialog`) for the three confirmations; `LibraryPanel.tsx` for `blankRow(rs[rs.length - 1]?.section)`; the existing tests in `assign.test.tsx` for fake API, query client and `userEvent` set-up.

## Steps
1. Rewrite and add the tests (names above); update the `// spec:` header. Run `assign.test.tsx` and see the new and rewritten tests fail for the right reason. Commit: `test(FB-2): assign editor starts empty, asks, units and moves`
2. Implement in `AssignScreen.tsx` and `app.css` until green; run the type check, then the whole web test suite once. Commit: `feat(FB-2): assign editor starts empty, asks, units and moves`

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` (once at the end: `npm test -w @calis/web`) · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only the three files in Files changed
- [ ] Every scenario in the list has a test with its exact name or a `// spec:` line naming it, and the `test(FB-2)` commit comes before the `feat(FB-2)` commit
- [ ] The 19 listed existing tests pass with the empty start and none was weakened (no removed assertion; no `.skip`/`.only`)
- [ ] A new workout from a `+` cell, `+ Giao bài cho…` and `Giao bài riêng` is empty: one `Bài tập 1` row on `Chọn bài…`, no note, no `Đang dùng` line, `Giao bài` disabled, `Chọn ít nhất một bài.` under it
- [ ] `Hủy` on a dirty workout shows `Bỏ bài đang soạn?` (or `Bỏ thay đổi?` when editing); `Tiếp tục soạn` keeps everything; on an untouched workout it closes without asking
- [ ] Copy over hand edits shows `Chép đè bài đang soạn?` with the body in the contract; `Tiếp tục soạn` keeps rows and note; `Chép đè` applies. Copy over an earlier copy or an untouched workout does not ask
- [ ] Rows show `hiệp` + `rep`, `hiệp` + `giây`, or `vòng` alone, following the exercise picked
- [ ] A wrong number marks only that input (`aria-invalid="true"`), disables `Giao bài`, and the reason reads `{name} ở dòng {n}: số … phải là số nguyên lớn hơn 0.`
- [ ] `↑`/`↓` exist with the aria-labels in the contract; row 1 cannot move up, the last row cannot move down; a move keeps exercise and numbers, is sent in the order shown, and makes `Hủy` ask
- [ ] A resting level reads `Nhóm … · nghỉ` in `Giao cho` before it is picked, and the rest sentence shows with no exercise picked
- [ ] No business rule added in the client beyond FB-1 presentation helpers; the API surface and fake API are unchanged
- [ ] Test and type check commands above pass; no debug output or new TODOs
- [ ] (qe-2, with the app running as in `npm start`) the editor's rows do not wrap or overflow at 320 and 360px in light and dark

## Rules that apply
- design.md Decisions 1 to 6 and the Contract section are the source; if the card and design.md disagree, stop and tell the TL.
- `docs/ui-spec.md` §5 (Giao bài), §3 (44px touch targets, icon rule; this change uses text glyphs `↑` `↓` like the existing `×`).
- Words are Vietnamese, exactly as above; code and test names English except UI strings.
- Do not edit `docs/ui-spec.md`; the TL does at close.
