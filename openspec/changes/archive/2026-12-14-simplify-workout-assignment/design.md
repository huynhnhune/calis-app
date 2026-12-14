## Context

See `proposal.md` (Why) and `specs/workout-assignment/spec.md` for the approved behaviour. This design covers only how the web client changes.

Current state, read on 2026-12-14:

- The whole Giao bài editor is one component, `AssignPanel` in `apps/web/src/features/assignments/AssignScreen.tsx` (496 lines). Its draft is `Draft = { target, dates, rows, note, editing, source }`; `pristine` is a JSON snapshot of target, sorted dates, rows and trimmed note; `dirty = snapshot(draft) !== pristine`; `pending: Draft | null` drives the one `ConfirmDialog` (`Bỏ bài đang soạn?` / `Bỏ thay đổi?`). The draft is kept per query client in the module-level `kept` WeakMap, so it survives tabs and screens.
- A new workout is filled by `startFrom(target, day)` (the target's last workout, or the member's group workout). That is the rule this change removes.
- `close()` drops the draft without asking. Copying (`Chép từ giáo án hoặc bài đã giao`) calls `change({ rows, note, source })` without asking.
- Rows show a select and two bare number inputs; the only unit word is `vòng` for a combo. Validation is one sentence (`Số hiệp, số rep hoặc giây phải là số nguyên lớn hơn 0.`). The blocker order is: no exercise, then wrong number, then days.
- The plan's day headers (`pg-h`) already only call `setDay`; no change in behaviour, only a named test.

**No database, API or migration change is needed.** Checked:

- `assign_workout(p_level, p_user, p_days, p_items jsonb, p_note)` (`supabase/migrations/20261128001900_assignment_and_comment_notifications.sql`) stores items through `normalise_items` (`20261128000400_workouts.sql`), which numbers positions by `row_number() over (order by section, ordinality)`. So the order of `p_items` is kept **within a section**; across sections the database sorts by section (`warm, skill, main, acc, cool`). Decision 4 keeps the editor's rows in non-decreasing section order, so the order shown is the order stored, with no database change.
- `assignment_overview` returns items through `assignment_items_json`, in position order; lessons are sorted by position in `supabaseApi.lessons()`. Rows loaded into the editor are therefore already in section order.
- Exercise units come from `api.exercises()` (`Exercise.unit: 'rep' | 's'`); a combo row is `round`. Everything the editor needs is already loaded.

## Goals / Non-Goals

**Goals:**
- One explicit client contract for the editor draft: rows with units and moves, the copy source, the hand-edit baseline, the dirty flag and one pending confirmation of three kinds.
- Pure, unit-tested helpers for unit words, number problems and row moves in `packages/domain`, so the iOS app can mirror them later.
- Every changed or new scenario has a named test; every test that relied on the old prefill is rewritten.

**Non-Goals:**
- No change to `assign_workout`, `normalise_items`, RLS, the fake API surface (`apps/web/src/test/fakeApi.ts`) or the local trial API.
- No section picker in the assign editor (sections stay invisible here; only the lesson library shows them).
- No new icon (see Decision 5). No change to the library or members editors.

## Decisions

### 1. A new workout is one blank row, no note, no source
`draftFor(target, day)` without `editing` or `lesson` returns `rows: [blankRow('main')]`, `note: ''`, `source: null`. `startFrom` is deleted. One blank row (`Chọn bài…`, 3 × 10) is kept rather than zero rows because the leader's next step is picking an exercise, and the existing empty-state rule (`Chọn ít nhất một bài.` under a disabled button) already covers it.
- Rejected: zero rows plus `+ Thêm bài`. One more tap for every new workout, and the row units would have nothing to show.
- Rejected: keeping `startFrom` behind a "use last workout" button. The stakeholder asked that nothing be chosen for him; copying the last workout stays one pick in the existing copy select (its `Bài đã giao gần đây` group lists it first).

### 2. Copying stays the existing select, guarded by a hand-edit baseline
The copy control keeps its label (`Chép từ giáo án hoặc bài đã giao`) and options. What changes is the guard: the draft carries `base`, a snapshot of rows and note taken when the workout opened and after every copy. `handEdited = work(draft) !== draft.base`. A copy asks only when `handEdited`; otherwise it applies at once and resets `base`.
- Rejected: asking whenever `dirty`. `dirty` also covers target and days, and an earlier copy makes the draft dirty, so "Copying over an earlier copy" would ask, which the spec forbids.
- Rejected: a separate "Chép" button next to the select. The select is already an explicit pick that names the source; a second control adds a step and no information.

### 3. One pending confirmation with three kinds
`pending` becomes a tagged union (`open` | `close` | `copy`). `open` and `close` show the existing drop dialog with the existing words, so closing asks "with the same question as opening another workout over it". `copy` has its own dialog, because what is dropped is only the hand edits, not the workout.
- Rejected: `window.confirm`. Not styled, not testable the same way, and the app already has `ConfirmDialog`.

### 4. A row's section belongs to its place in the list
`assign_workout` orders items by section first. To keep "the workout SHALL be assigned in the order shown", the editor keeps sections non-decreasing from top to bottom:
- A move swaps the two rows' exercise and numbers (and React key); each place keeps its section. A warm-up moved below a main row becomes main.
- `+ Thêm bài` adds a row with the section of the last row (`'main'` when there is none), as `LibraryPanel` already does with `blankRow(rs[rs.length - 1]?.section)`.
- Changing a row's exercise keeps its section; deleting a row cannot break the order.
- Rejected: sections travel with the row. The database would then store a different order from the one shown whenever a copied lesson with warm-up or cool-down rows is reordered.
- Rejected: a database change (order by ordinality only). It changes how every member's workout is grouped and needs a migration; out of scope.
- Cost: in a copied lesson whose last row is a cool-down, a hand-added row is now a cool-down too (today it is `main`, shown last in the editor but stored before the cool-down). Members see it under `Giãn cơ`, which matches where the leader put it.

### 5. Move controls are text glyphs, like `×`
Each row gets `↑` and `↓` buttons, the same 44px ghost style as the row's `×`. No Lucide icon is added, so `icons.tsx`, the generated prototype `ICON` block and `icons.test.tsx` stay untouched.
- Rejected: `LuArrowUp`/`LuArrowDown`. Consistent with `docs/ui-spec.md` §3, but it couples the UI FB to the prototype FB through `icons:sync`; the row's existing `×` is already a glyph.

### 6. Blocker order: days first, then exercises, then numbers
The reason under the disabled button becomes, in this order: no training day (`{who} nghỉ vào ngày đã chọn, chọn ngày khác.` or `Chọn ít nhất một ngày.`), then `Chọn ít nhất một bài.`, then the first wrong number. With empty new workouts, the old order would hide "the target rests" behind `Chọn ít nhất một bài.`, breaking "The editor says the target rests".

### 7. Pure helpers in `packages/domain/src/rows.ts`
Unit words, the number check and row moves are pure and shared with the iOS app later, so they go to `@calis/domain` with their own unit tests, in a new file (disjoint from `format.ts`).

### Architecture decisions
None. Decisions 1 to 7 are local to this change; no new dependency, service or cross-cutting pattern. The stakeholder's product decisions are in `knowledge/decisions/simplify-assigning.md` (now `stable`).

## Contract

### Data model, database functions, RLS, seed
No change. The editor keeps calling `api.assignWorkout(target, dates, items, note)` and `api.saveLesson(null, name, note, items)` with `items` in the order shown. Trial seed and prototype seed `ver` do not change (no sample data changes).

### Domain helpers — new file `packages/domain/src/rows.ts`, exported from `packages/domain/src/index.ts`

```ts
import type { Unit } from './format';

/** Words beside a row's numbers. `reps` is null for a combo (one number, rounds). */
export function unitWords(unit: Unit): { sets: 'hiệp' | 'vòng'; reps: 'rep' | 'giây' | null };
// 'rep'   -> { sets: 'hiệp', reps: 'rep' }
// 's'     -> { sets: 'hiệp', reps: 'giây' }
// 'round' -> { sets: 'vòng', reps: null }

/** True for a whole number above zero. */
export function isCount(n: number): boolean;            // Number.isInteger(n) && n > 0

/** The first wrong number of a row, or null. Sets are checked before reps; a combo has no reps. */
export function rowProblem(row: { sets: number; reps: number; unit: Unit }): 'sets' | 'reps' | null;

/** Whether the row at `index` of `length` rows can move by `step`. */
export function canMoveRow(index: number, length: number, step: -1 | 1): boolean;
// step -1: index > 0; step 1: index < length - 1

/**
 * Moves a row one place. The two rows swap everything except `section`, which stays with its place,
 * so sections stay in order top to bottom. Out of range: returns a copy, unchanged.
 */
export function moveRow<T extends { section: string }>(rows: readonly T[], index: number, step: -1 | 1): T[];
```

### Editor state — `AssignPanel` in `AssignScreen.tsx`

```ts
type Row = ItemInput & { key: number };
type Draft = {
  target: string;               // 'level:mid' | 'member:<uuid>'
  dates: string[];
  rows: Row[];                  // order shown = order sent
  note: string;
  editing: Dated | null;        // the assigned workout opened with ✓ / Sửa / a target that has one
  source: string | null;        // what the rows came from, shown as `Đang dùng {source}, sửa nếu cần.`; null until a copy or a lesson
  base: string;                 // work(draft) when the workout opened or was last copied; hand edits = work(draft) !== base
};
type Pending =
  | { kind: 'open'; next: Draft }                                     // another workout over unsaved work
  | { kind: 'close' }                                                 // Hủy with unsaved work
  | { kind: 'copy'; rows: Row[]; note: string; source: string };      // a copy over hand edits

const work = (rows: ItemInput[], note: string) => JSON.stringify([rows.map(itemInput), note.trim()]);
// snapshot(d) is unchanged: [target, sorted dates, rows, trimmed note]. Row order is part of it, so a move is dirty.
const dirty = Boolean(draft) && snapshot(draft!) !== pristine;
const handEdited = Boolean(draft) && work(draft!.rows, draft!.note) !== draft!.base;
```

- `base` lives inside `Draft`, so the `kept` WeakMap carries it across tabs and screens with no change to `Kept`. `pending` stays out of `kept` (as today).
- Every `Draft` built by `draftFor` sets `base = work(rows, note)` of what it opened with.
- `blankRow(section: Section = 'main'): Row` replaces `blankItem`: `{ section, exercise: null, combo: null, sets: 3, reps: 10, key: rowKey++ }`.
- `unitOf(row): Unit` = `row.combo ? 'round' : exercises.data?.find((x) => x.id === row.exercise)?.unit ?? 'rep'`. A blank row reads as `rep`.

### Editor actions

| Action | Rule |
|---|---|
| `draftFor(target, day)` (new) | `{ rows: [blankRow()], note: '', source: null, editing: null, base }` |
| `draftFor(target, day, { editing })` | rows and note of that workout, `source: null` (unchanged) |
| `draftFor(target, day, { lesson })` | rows and note of the lesson, `source: 'giáo án {name}'` (unchanged; "Giao bài này" path) |
| `request(next)` / `replace(next)` | unchanged, except `replace` sets `pending = { kind: 'open', next }` when `dirty` |
| `requestClose()` (the `Hủy` button) | `dirty` → `pending = { kind: 'close' }`; else `close()` |
| `copy(rows, note, source)` (the copy select) | `handEdited` → `pending = { kind: 'copy', rows, note, source }`; else `applyCopy` |
| `applyCopy(rows, note, source)` | `change({ rows, note, source, base: work(rows, note) })`; `pristine` is **not** reset (the workout is still unsaved) |
| `moveRow(index, step)` | `change({ rows: moveRow(draft.rows, index, step) })` from `@calis/domain`; only reachable when `canMoveRow` |
| `addRow()` | `change({ rows: [...rows, blankRow(rows.at(-1)?.section ?? 'main')] })` |
| Assign / save lesson | `items = rows.filter(exercise or combo).map(itemInput)`, in the order shown |

Copy sources keep today's labels: a lesson `giáo án {name}`; an earlier workout `bài của {targetName} · {dayLabel(day)}`.

### Confirmations

| `pending.kind` | Title | Body | Cancel (keeps work) | Confirm |
|---|---|---|---|---|
| `open`, `close` | `Bỏ thay đổi?` if `isEdit`, else `Bỏ bài đang soạn?` | today's text: `Thay đổi ở bài của {who} · {days} chưa lưu.` / `Bài cho {who} · {days} chưa giao.` | `Tiếp tục sửa` / `Tiếp tục soạn` | `Bỏ thay đổi` / `Bỏ bài này` → `open`: `show(next)`; `close`: `close()` |
| `copy` | `Chép đè bài đang soạn?` | `Bài tập và ghi chú đã sửa sẽ được thay bằng {source}.` | `Tiếp tục sửa` / `Tiếp tục soạn` | `Chép đè` → `applyCopy(...)` |

Cancel always sets `pending = null` and leaves the draft, rows, note and days exactly as they were. Closing or copying never asks when there is nothing to lose (`!dirty` for close, `!handEdited` for copy).

### Validation and the blocker

- Rows without an exercise or combo are ignored (not sent, not marked), as today.
- For each picked row, `rowProblem({ sets, reps, unit: unitOf(row) })`. A wrong field gets `aria-invalid="true"` on its input and the row gets class `invalid`; all wrong rows are marked.
- `blocker`, first match wins:
  1. `draft.dates.length && !validDates.length` → `{who} nghỉ vào ngày đã chọn, chọn ngày khác.`
  2. `!draft.dates.length` → `Chọn ít nhất một ngày.`
  3. no picked row → `Chọn ít nhất một bài.`
  4. first wrong row, 1-based index `n`, name `exercise name` or the combo `code` → `{name} ở dòng {n}: số {word} phải là số nguyên lớn hơn 0.` where `word` is `unitWords(unit).sets` for `'sets'` and `.reps` for `'reps'` (e.g. `Plank ở dòng 2: số giây phải là số nguyên lớn hơn 0.`).
- `validItems` (used by `Lưu bài này thành giáo án`) = at least one picked row and no `rowProblem`.

### UI per touched element (Giao bài tab only)

**Plan.** No change. A day header (`pg-h`) only sets the day; a `+` cell opens a new (empty) workout; a `✓` cell opens that workout for editing. Hint stays `Bấm ô để giao hoặc sửa · ✓ đã giao · + chưa giao · – nghỉ`.

**Giao cho (editor select).** Level options read `Nhóm {level}{rest}{hasOne}`, where `rest = ' · nghỉ'` when the roster of `draft.dates[0] ?? day` is loaded and nobody of that level trains that day. While that roster is loading, no level is marked. Member options unchanged (`· nghỉ` already).

**Source line.** `Đang dùng {source}, sửa nếu cần.` only when `source` is set (after a copy, or a lesson from the library). A new workout shows no source line.

**Exercise rows.** The field label becomes `Bài tập`. Each row (`.assign-exercise`, a two-line grid):

```
line 1: [ Select "Bài tập n" (1fr) ]                                   [ × "Xóa dòng n" 44px ]
line 2: [ input 44px ] hiệp|vòng   [ input 44px ] rep|giây (absent for a combo)   [ ↑ 44px ] [ ↓ 44px ]
```

- Input aria-labels stay `Số hiệp` / `Số vòng` / `Số rep` / `Số giây` (the e2e and tests use them).
- Unit words: `<span className="unit small muted">`, 4px from their input; they change as soon as the row's exercise changes.
- Move buttons: `type="button"`, class `btn ghost`, text `↑` / `↓`, aria-labels `Chuyển dòng {n} lên` / `Chuyển dòng {n} xuống`; `disabled` when `!canMoveRow`. Both are disabled for a single row.
- Invalid: `.assign-exercise.invalid input[aria-invalid="true"] { border-color: var(--danger); }`.
- Width check at 320px: the card content is 264px; line 2 is 44 + 4 + 28 + 8 + 44 + 4 + 28 = 160px of numbers, 8px gap, 96px of moves. It must not wrap or overflow at 320, 360, 768 and 1280px, light and dark.

**States.**

| State | What shows |
|---|---|
| Loading (exercises or combos not in) | row selects list what is loaded; unit words fall back to `hiệp` / `rep` (today's behaviour for labels) |
| Empty (new workout) | heading `Bài mới`, no source line, one blank row with `hiệp` / `rep`, ↑ and ↓ disabled, button `Giao bài` disabled, `Chọn ít nhất một bài.` under it |
| Copied | rows and note of the source, `Đang dùng {source}, sửa nếu cần.`; `Hủy` now asks (dirty) |
| Moved | rows in the new order, each with its own numbers and units; `Hủy` asks; button enabled if otherwise valid |
| Invalid number | that input marked, button disabled, reason names the exercise and row |
| Target resting | `Giao cho` level reads `· nghỉ`; after picking it, the reason is the rest sentence even with no exercise picked |
| Server error | unchanged: `errorText` in the form |
| Unsaved, tab switch / other screen / reload | unchanged: kept until reload (`kept` carries `source` and `base`); a reload drops it, as today |

## Module map

Independent parts touch disjoint files. FB-2 imports FB-1's exports, so FB-1 merges first (it is small); FB-3 and FB-4 can be written in parallel with FB-2 and are verified after FB-2 is merged.

| Part | Lane | Files | Imitate |
|---|---|---|---|
| FB-1 Domain row helpers | `[ui]` | new `packages/domain/src/rows.ts`, new `packages/domain/src/rows.test.ts`, edit `packages/domain/src/index.ts` | `packages/domain/src/format.ts`, `format.test.ts` |
| FB-2 Editor | `[ui]` | edit `apps/web/src/features/assignments/AssignScreen.tsx`, edit `apps/web/src/features/assignments/assign.test.tsx`, edit `apps/web/src/shared/styles/app.css` (`.assign-exercise` block, lines 224–229) | `AssignScreen.tsx` itself (pending dialog at the end of `AssignPanel`); `LibraryPanel.tsx` for `blankRow(section)` |
| FB-3 Journeys and layout | `[e2e]` | edit `apps/web/e2e/journeys.spec.ts`, edit `apps/web/e2e/layout.spec.ts` | the existing tests in those files |
| FB-4 Prototype | `[proto]` | edit `prototype/index.html`; rebuilt `demo/index.html` and the Chakra build | the prototype's `draftFor`, `dclose`, `dr-tpl` handlers |

FB-4 details: remove `startFrom`; `dclose` asks through the prototype's own confirm (same words); copying over hand edits asks; rows show unit words and ↑/↓; `Giao cho` levels read `· nghỉ`. No seed change, so the seed `ver` stays. Then `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`, `npm run visual:compare -w @calis/web -- --workers=1`.

## Test strategy

Every test file keeps a `// spec:` header listing its requirements and the tests per requirement; FB-2 rewrites the header of `assign.test.tsx` (drop "A new workout starts from the last one"; add the four new requirements and the two new scenarios of modified ones). New tests are named with the scenario name.

### Scenario → test

| Requirement · Scenario | Layer · file | Test |
|---|---|---|
| Resting members · Whole level rests | db · `supabase/tests/` (existing) | unchanged |
| Resting members · The editor says the target rests | component · `assign.test.tsx` | rewrite "a target that rests on the chosen day…": opens empty; the rest sentence shows with no exercise picked; pick an exercise, pick Friday, assign |
| Resting members · Personal workout for a member who rests today | component · `assign.test.tsx` | existing "'Giao bài riêng' for someone resting today…" (fix comment "nothing to copy yet" → empty) |
| Resting members · A resting level is marked before it is picked | component · `assign.test.tsx` | **new** "A resting level is marked before it is picked" (today: `Nhóm Nền tảng · nghỉ`, `Nhóm Trung cấp · đã có bài` without `· nghỉ`) |
| Editor opens only… · Looking at a day | component | existing "opens no editor until…" |
| Editor opens only… · Tapping a day in the plan | component · `assign.test.tsx` | **new** "Tapping a day in the plan" (tap `T6, 27/11`, where Trung cấp is `+`: day card shows it, no form) |
| Editor opens only… · The day's targets / Everyone rests | component | existing |
| New workout starts empty · A level's new workout starts empty | component · `assign.test.tsx` | **rewrite** 'a "+" cell opens that group and day, filled with its last workout, and assigns it in one tap' (blank row, no note, no `Đang dùng`, disabled with reason; then pick an exercise and assign; status and closed editor as before) |
| New workout starts empty · A personal new workout starts empty | component · `assign.test.tsx` | **rewrite** "a personal workout is for the person the leader picks, starting from their group's workout that day" and **rewrite** "'Giao bài riêng' starts from what the member's group does that day" (both: empty, no source) |
| New workout starts empty · Copying says where it came from | component · `assign.test.tsx` | **rewrite** "copying a lesson or an earlier workout replaces the rows and says where they came from" (copy `today-mid` → `Đang dùng bài của Nhóm Trung cấp · T5, 26/11, sửa nếu cần.`) |
| New workout starts empty · A lesson chosen in the library | component · `assign.test.tsx` | existing '"Giao bài này" in the library fills…' (rename to the scenario) |
| New workout starts empty · An empty workout cannot be assigned | component · `assign.test.tsx` | **rewrite** "a group with no earlier workout starts empty and explains why…" |
| Closing or copying… · Closing a new workout not assigned | component · `assign.test.tsx` | **new** (4 days via `Ngày chưa giao · 7 ngày tới`, `Hủy` → `Bỏ bài đang soạn?` with `4 ngày, từ T6 27/11`; `Tiếp tục soạn` keeps it) |
| Closing or copying… · Closing changes not saved | component | **new** (✓ cell, change sets, `Hủy` → `Bỏ thay đổi`; editor closes; `assignWorkout` not called) |
| Closing or copying… · Closing an untouched workout | component | **new** |
| Closing or copying… · Copying over rows changed by hand | component | **new** (`Chép đè bài đang soạn?`; keep → rows and note unchanged; `Chép đè` → Leg day) |
| Closing or copying… · Copying over an earlier copy | component | **new** (Leg day then `past-mid`: no dialog, `Đang dùng bài của Nhóm Trung cấp · T2, 23/11, sửa nếu cần.`) |
| Row units · A row counted in reps / A timed row / A combo row | component · `assign.test.tsx`; unit · `rows.test.ts` (`unitWords`) | **new** reps and timed tests; **rewrite** "a combo row counts rounds and has no rep field" (pick exercises first; no prefilled `dips`) |
| Row units · A wrong number is pointed at | component · `assign.test.tsx`; unit · `rows.test.ts` (`rowProblem`, `isCount`) | **rewrite** "sets and reps must be whole numbers above zero, and at least one exercise is needed" (Pull-up row 1, Plank row 2; clear seconds of row 2; only row 2 `aria-invalid`; reason names Plank; keep the 2.5 and empty-rows checks) |
| Rows can be moved · Moving a row up | component; unit · `rows.test.ts` (`moveRow`) | **new** (Pull-up, then `Khởi động cổ tay`: add the exercise to the test's `exercises` mock as `{ id: 'wrist', name: 'Khởi động cổ tay', unit: 'rep' }`) |
| Rows can be moved · The ends of the list | component; unit (`canMoveRow`) | **new** (copy Leg day + one added row = 3 rows) |
| Rows can be moved · A moved row is an unsaved change | component | **new** (✓ cell of mid, `Chuyển dòng 2 lên`, `Hủy` → `Bỏ thay đổi?`) |
| (unit only) section stays with its place | unit · `rows.test.ts` | **new** "a moved row takes the section of its new place" |

### Existing tests that rewrite because a new workout is empty

Found with `grep -n "chưa giao bài'\|member:minh\|Giao bài riêng" apps/web/src/features/assignments/assign.test.tsx` and reading each test that clicks `Giao bài`, `Lưu` or reads the note after opening a new workout:

- `assign.test.tsx`
  - 'a "+" cell opens that group and day, filled with its last workout, and assigns it in one tap' (→ A level's new workout starts empty)
  - "a group with no earlier workout starts empty and explains why it cannot be assigned yet" (→ An empty workout cannot be assigned)
  - "a personal workout is for the person the leader picks, starting from their group's workout that day"
  - "'Giao bài riêng' starts from what the member's group does that day"
  - "picking a target that already has a workout asks before dropping what was written" (note becomes `Bài thử.`, not the group note + `Bài thử.`)
  - "a target that rests on the chosen day says why and lets the leader pick another day" (blocker order; pick an exercise before assigning)
  - "more days: the quick pick adds only days without a workout…" (copy `today-mid` first; then the note expectation holds)
  - "sets and reps must be whole numbers above zero…" (→ A wrong number is pointed at)
  - "a combo row counts rounds and has no rep field"
  - "copying a lesson or an earlier workout replaces the rows…" (→ Copying says where it came from)
  - "saving the rows as a lesson needs a name the library does not have yet" (copy `today-mid` first; `Lưu bài này thành giáo án` is disabled on an empty workout)
  - "Enter in the lesson name saves the lesson and does not assign the workout" (same)
  - "shows server errors in the editor" (pick an exercise first; `Giao bài` is disabled when empty)
  - "looking at another day keeps the workout being written and its day" (pick an exercise before assigning)
  - '"Sửa" over a new workout being written asks first…' (note becomes ` Thêm 1 hiệp.`)
  - "after another screen, the workout being written, its unsaved changes and the day looked at are all still there" (note becomes ` Mang dây kháng lực.`)
  - "a link from Lịch shows its own day and keeps the workout being written" (same)
  - "a lesson from Thư viện over unsaved work asks first…" (note expectations)
  - "days that passed while the leader was away drop out of the workout being written" (pick an exercise before assigning)
- `apps/web/e2e/journeys.spec.ts`
  - "leader assigns from the weekly plan and can remove the assigned workout" (line 34: asserts `^Đang dùng bài đã giao ` and assigns at once → assert no source line and disabled button, copy the first `Bài đã giao gần đây` option, then assign)
  - "a half-written workout waits while the leader looks at the library and the calendar" (line 57: types only a note then assigns → pick an exercise in `Bài tập 1` before assigning)
- `apps/web/e2e/layout.spec.ts` "Narrow phone: Giao bài, soạn bài": still passes; add a step that copies the first lesson so the check covers several rows with units and move buttons at 360px.
- Unaffected (checked): `library.test.tsx`, `members.test.tsx`, `visual-parity.spec.ts` (its `assign-form` opens a `✓` cell), `app-shell.spec.ts`, all `supabase/tests`.

### Commands
- `npm test -w @calis/domain` (FB-1)
- `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` (FB-2), then `npm test -w @calis/web`
- `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts` (FB-3, after FB-2 is merged)
- `npm run visual:compare -w @calis/web -- --workers=1` (FB-4)
- Integration: `npm run check` and `npm run e2e -w @calis/web -- --workers=1`; qe-2 screenshots the editor at 320, 360, 768 and 1280px, light and dark: empty, copied, moved, invalid.

## Labels for `docs/ui-spec.md` §5 (TL updates at close; not edited here)

- Ways in: add that a day header in the plan only shows that day; `✓` and `Sửa` open an existing workout; `+`, `+ Giao bài cho…`, `Giao bài riêng` open an empty one; `Giao bài này` holds the lesson.
- Editor: `Đang dùng …, sửa nếu cần.` appears only after a copy or a lesson from the library, never when a new workout opens. A new workout has one blank row and `Chọn ít nhất một bài.` under the disabled button.
- Copy control: label unchanged (`Chép từ giáo án hoặc bài đã giao`). Copy over hand edits: `Chép đè bài đang soạn?`, `Bài tập và ghi chú đã sửa sẽ được thay bằng ….`, buttons `Tiếp tục soạn` / `Tiếp tục sửa` and `Chép đè`.
- Rows: field label `Bài tập` (was `Bài tập · hiệp (hoặc vòng) · rep hoặc giây`). Line 1 the exercise select and `×`; line 2 the numbers with `hiệp` / `vòng` and `rep` / `giây`, then `↑` `↓` (`Chuyển dòng n lên` / `Chuyển dòng n xuống`), disabled at the ends.
- Wrong number: the input is marked in the danger colour; the reason is `{Bài} ở dòng n: số … phải là số nguyên lớn hơn 0.` (replaces `Số hiệp, số rep hoặc giây phải là số nguyên lớn hơn 0.`). Reason order: days, then `Chọn ít nhất một bài.`, then numbers.
- `Giao cho`: a level with nobody training that day reads `Nhóm … · nghỉ`, before `· đã có bài`.
- Dropping unsaved work: the editor's `Hủy` uses the same dialog (`Bỏ bài đang soạn?` / `Bỏ thay đổi?`); an untouched workout closes without it.
- Plan hint `Bấm ô để giao hoặc sửa · ✓ đã giao · + chưa giao · – nghỉ`: unchanged, still fits.

## Risks / Trade-offs

- [Assigning the same workout again takes one more pick] → The stakeholder accepted this cost; the copy select lists recent workouts newest first.
- [Section of a hand-added or moved row changes (Decision 4)] → Only for copied lessons with warm-up, skill, accessory or cool-down rows; the stored order then matches the editor. Covered by a unit test.
- [Line 2 of a row is exactly 264px at 320px] → Unit words use `--fs-small`; the layout e2e at 360px and qe-2's 320px screenshots catch overflow. Fallback for the dev if it overflows: inputs 40px wide (not the 44px move buttons).
- [Many test rewrites in one file] → One FB owns `assign.test.tsx` end to end, test commit before feat commit, so the reds show the old prefill tests failing for the right reason.
- [Prototype drifts from the app] → FB-4 is part of the change and the visual parity run is in the definition of done.

## Migration Plan

Client-only. No data migration, no backwards-compatibility concern (no API or stored shape changes; a draft kept in memory from before a deploy is dropped on reload, as today). Rollback: revert the change branch's merge; nothing in the database to undo.
