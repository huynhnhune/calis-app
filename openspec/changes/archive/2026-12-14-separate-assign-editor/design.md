## Context

See `proposal.md` (Why) and `specs/workout-assignment/spec.md` for the approved behaviour. The stakeholder answered the three open questions on 2026-12-14 (`knowledge/decisions/separate-assign-editor.md`): leaving through the bottom tabs keeps the draft (Q1); the back control returns to where the editor was opened from, while assigning, saving and deleting always land on Giao bài (Q2); `Hủy` is removed and only the back control stays (Q3, the PO's recommendation, taken by the SA).

Current state, read on 2026-12-14 in `apps/web/src/features/assignments/`:

- `AssignScreen` (lines 24–56) owns the inner tab (`assign | library | members`), `showLessons`, `memberProfile: boolean` and `preset: { lesson?, member? }`. It renders `← Lịch` and `<h2>Giao bài</h2>` unless the lesson list or a member profile is open, then `ViewTabs` with `hideList={showLessons || memberProfile}`. `openAssign(preset)` closes the lesson list and profile and switches to the `assign` tab.
- The bottom app navigation (`AppShell`, `App.tsx`) is hash based (`#assign`, `#today`, …). Leaving for Lịch unmounts `AssignScreen`; coming back mounts a fresh one with `tab = 'assign'`. Nothing in the app shell needs to change: the "tabs" the spec hides are `ViewTabs`' list, and the bottom navigation stays (Q1 relies on it).
- `AssignPanel` (lines 91–529) owns everything else: data queries, `day`, `draft`, `pristine`, `pending`, `moreDays`, `lessonName`, `message`, `confirmDelete`. It renders the plan card, the day card and, when `draft` is set, `<form class="card assign-form" aria-label="Soạn bài">` **below** them. The day card's select is hidden while a draft is open (`!draft && anyoneTrains`).
- What the leader leaves is kept per query client in the module-level `kept` WeakMap (`Kept = { userId, visit, day, draft, pristine, moreDays, lessonName }`), written by an effect after every render. A reload makes a new query client, so the draft is gone.
- Opening paths: plan cell and `Sửa` call `request(next)` (same workout → scroll; else `replace`); the day select calls `request(draftOn(...))`; the preset effect (lesson, member) calls `request` or `replace` once the day's data is in. `replace` asks (`pending.kind = 'open'`) when `dirty`. `show(next)` also moves `day` to the draft's first day.
- `Hủy` calls `requestClose` (asks `Bỏ bài đang soạn?` / `Bỏ thay đổi?` when `dirty`). `assign.onSuccess` sets the day message, moves `day` to the first assigned day when it is in the next 7 days, and closes. `remove.onSuccess` closes and says `Đã xóa bài.` without moving `day`.
- Rows render `↑` `↓` from `canMoveRow` / `moveRow` (`packages/domain/src/rows.ts`); `app.css` line 229 (`.assign-nums .btn`) styles only those buttons.
- `MembersPanel` keeps the open profile in its own `useState` and reports only `open: boolean` through `onProfileChange`; when it unmounts (tab switch), the profile is lost. `LibraryPanel`'s lesson list is already controlled by `AssignScreen` (`showLessons`).

**No database, API, RPC, RLS, seed or migration change.** The fake API (`apps/web/src/test/fakeApi.ts`) and the trial API are untouched.

## Goals / Non-Goals

**Goals:**
- The editor is a state of `AssignPanel`, not a route and not a page load: when a draft is open, `AssignPanel` renders the editor screen **instead of** the plan and day card, and `AssignScreen` hides its header and the `ViewTabs` list.
- One return target per open editor, kept with the draft, so the back control works after a trip to Lịch.
- Every ADDED and MODIFIED scenario has a component test with its exact name; every REMOVED scenario's test is deleted.
- Dead code goes: `request`, `sameDraft`, the scroll-to-form logic, `Hủy`, the move buttons and the move helpers.

**Non-Goals:**
- No hash route for the editor (`#assign/edit` or similar). Browser back is not wired to the editor's back control.
- No change to the editor's content and rules (targets, copy, days, units, numbers, delete confirm, save as lesson), to `LibraryPanel.tsx`, to the plan grid or to the day card's contents.
- No change to `App.tsx`, `AppShell.tsx` or `ViewTabs.tsx`.

## Decisions

### 1. The editor screen is a render mode of `AssignPanel`
`AssignPanel` returns either the plan view (plan card + day card) or the editor screen, never both: `draft ? <EditorScreen/> : <PlanView/>` (both inline JSX in the same component; no new file). It tells `AssignScreen` through `onEditorChange(open)` so the header and tab list hide.
- Rejected: a hash route (`#assign/new/...`). The draft is unsaved client state that cannot be put in a URL, reload must drop it (spec "Reloading drops the workout"), and the bottom navigation already uses the hash for screens.
- Rejected: moving the draft up to `AssignScreen` or a new `AssignEditor.tsx`. Every derived value (rosters, assignments, `targetLabel`, `draftFor`, mutations) lives in `AssignPanel`; splitting it is a large refactor for a layout change. The lesson and member ways in already switch to the `assign` tab before the editor opens, so `AssignPanel` is always mounted when the editor is shown.
- `onEditorChange` is called from `useLayoutEffect`, so a kept draft shown on mount hides the header before the first paint (no flash of the tabs).

### 2. The return target is state kept with the draft
`type ReturnTo = { kind: 'assign' } | { kind: 'library' } | { kind: 'member'; member: string }`. `AssignPanel` sets it when it opens a workout (plan cell, `Sửa`, day select → `assign`; preset lesson → `library`; preset member → `member`), stores it in `kept`, and hands it to `AssignScreen.onBack` when the leader goes back. `AssignScreen` restores the lesson list (`showLessons = true`, tab `library`) or the member's profile (new `MembersPanel` prop `initialProfile`).
- Rejected: always back to Giao bài (Q2 option 2, not chosen by the stakeholder).
- Rejected: keeping the return target in `AssignScreen` state. `AssignScreen` remounts after Lịch with fresh state; only `kept` survives.

### 3. Leaving writes `kept` before navigating away
Going back to Thư viện or Thành viên switches the tab in the same React batch as `close()`, so `AssignPanel` unmounts **without rendering again** and its `kept` effect never sees `draft: null`. Coming back to Giao bài would then show the dropped draft. `leave()` therefore calls `kept.set(qc, { …, draft: null, … })` synchronously before calling `onBack`. Test "Back to the library" checks this by opening the Giao bài tab afterwards.

### 4. `show()` no longer moves the day looked at
Spec "Back to the day looked at" and "A link from Lịch" need `day` to stay what the leader was looking at while the editor is open. Only `assign.onSuccess` and `remove.onSuccess` move `day` (to the workout's first day when it is in the plan's 7 days), per "Assigning goes back to Giao bài".

### 5. Opening paths call `openEditor`, never `replace`
While the plan view is visible there is no draft (invariant of Decision 1), and the lesson and member tabs cannot be reached while a draft is kept (the editor is shown on every return to Giao bài). So every way in opens directly with `openEditor(next, from)`. `replace` stays only for the `Giao cho` select inside the editor (switching to a target that already has a workout that day), which keeps the `Bỏ bài đang soạn?` / `Bỏ thay đổi?` question for the unchanged requirement "An existing workout is edited, not written over".

### 6. The back control names its destination
Text `← Giao bài`, `← Giáo án` (the lesson list's heading) or `← {member name}` (the profile's heading), class `btn ghost back`, as `← Lịch`, `← Giao bài` and `← Thành viên` elsewhere on these screens. `Hủy` is removed (Q3), so the editor's actions are the primary button alone.

### 7. Delete the move helpers
`canMoveRow` and `moveRow` and their 9 unit tests are deleted from `packages/domain`. They have no other user, the stakeholder removed the feature, and the spec drops their scenarios. Git keeps them if a reorder ever returns (with drag and drop, the proposal's Out of scope, they would not fit anyway).
- Rejected: keeping them with a note. Dead exports invite a dev to wire them back and keep tests for removed scenarios alive.

### Architecture decisions
None in `knowledge/decisions/`: these are local client choices recorded here. The stakeholder's answers are recorded in `knowledge/decisions/separate-assign-editor.md` (now `stable`).

## Contract

### Data model, database functions, RLS, seed, client API
No change. `api.assignWorkout`, `api.deleteAssignment`, `api.saveLesson` are called exactly as today.

### `packages/domain/src/rows.ts`
Delete `canMoveRow` and `moveRow`. Keep `unitWords`, `isCount`, `rowProblem` unchanged. Change the file comment to `// Pure helpers for the workout assignment rows (unit words and wrong numbers).` `index.ts` keeps `export * from './rows';` (no edit).

### `AssignScreen` (component in `AssignScreen.tsx`)
State:
| Name | Type | Initial | Meaning |
|---|---|---|---|
| `tab` | `Tab` | `'assign'` | as today |
| `showLessons` | `boolean` | `false` | as today |
| `profile` | `string \| null` | `null` | replaces `memberProfile: boolean`; the member whose profile is open |
| `preset` | `{ lesson?: Lesson; member?: string }` | `{}` | as today |
| `editorOpen` | `boolean` | `false` | the editor screen is shown |

Functions:
- `openAssign(value)`: `setShowLessons(false); setProfile(null); setPreset(value); setTab('assign')` (as today, with `profile`).
- `goBack(to: ReturnTo)`: `setEditorOpen(false); setPreset({});` then `library` → `setShowLessons(true); setTab('library')`; `member` → `setProfile(to.member); setTab('members')`; `assign` → nothing more.

Render:
- `← Lịch` and `<h2>Giao bài</h2>` only when `!showLessons && profile === null && !editorOpen`.
- `ViewTabs … hideList={showLessons || profile !== null || editorOpen}`.
- `<AssignPanel preset={preset} userId={me.data.id} visit={visit} onEditorChange={setEditorOpen} onBack={goBack} />`
- `<LibraryPanel …/>` unchanged.
- `<MembersPanel initialProfile={profile} onProfileChange={setProfile} onAssign={(member) => openAssign({ member })} />`

Export `type ReturnTo` from `AssignScreen.tsx` (module scope, above `AssignScreen`).

### `MembersPanel` (`MembersPanel.tsx`)
Props become `{ onAssign?: (member: string) => void; onProfileChange?: (member: string | null) => void; initialProfile?: string | null }`.
- `const [open, setOpen] = useState<string | null>(initialProfile ?? null);`
- `showProfile(id)` calls `onProfileChange?.(id)` (the id, not a boolean). Nothing else changes; `MemberDetailView`'s `← Thành viên` still calls `showProfile(null)`.

### `AssignPanel` state and helpers
Props: `{ preset; userId; visit; onEditorChange: (open: boolean) => void; onBack: (to: ReturnTo) => void }`.

`Kept` gains `returnTo: ReturnTo`. New state `const [returnTo, setReturnTo] = useState<ReturnTo>(left?.returnTo ?? { kind: 'assign' });` and the `kept` effect stores it (add to the object and the dependency list).

Removed: `form` ref, `openKey`, `scrolledTo` and its effect, `sameDraft`, `request`, `requestClose`, the `canMoveRow`/`moveRow` imports.

Changed and new:
| Name | Behaviour |
|---|---|
| `show(next)` | as today **without** `if (next7.includes(...)) setDay(...)` |
| `openEditor(next: Draft, from: ReturnTo)` | `setReturnTo(from); show(next); document.body.scrollIntoView?.();` |
| `leave()` | `kept.set(qc, { userId, visit, day, draft: null, pristine: '', moreDays: false, lessonName: null, returnTo: { kind: 'assign' } }); const to = returnTo; close(); setMessage(null); setConfirmDelete(null); setReturnTo({ kind: 'assign' }); onBack(to); document.body.scrollIntoView?.();` |
| `requestBack()` | `if (dirty) setPending({ kind: 'close' }); else leave();` |
| `close()` | unchanged (draft null, pending null, moreDays false, lessonName null) |
| `useLayoutEffect(() => onEditorChange(Boolean(draft)), [Boolean(draft)])` | reports the mode; `useLayoutEffect` from `react` |
| `backLabel` | `returnTo.kind === 'library' ? 'Giáo án' : returnTo.kind === 'member' ? memberName(returnTo.member) : 'Giao bài'` |

Ways in (all with no draft open):
| Way in | Call |
|---|---|
| plan cell `✓`/`+` | `openEditor(draftFor(\`level:${level}\`, d, { editing: existing }), { kind: 'assign' })` |
| `Sửa` on a workout | `openEditor(draftFor(assignmentTarget(a), a.day, { editing: a }), { kind: 'assign' })` |
| day select `+ Giao bài cho…` | `openEditor(draftOn(e.target.value, day), { kind: 'assign' })`; the select renders when `anyoneTrains` (drop `!draft &&`, the plan view never has a draft) |
| preset member | `openEditor(draftFor(target, d, { editing: … }), { kind: 'member', member: preset.member })` (target and day rule unchanged) |
| preset lesson | `openEditor(draftFor(…, { lesson: preset.lesson }), { kind: 'library' })` (slot rule unchanged) |

Mutations:
- `assign.onSuccess`: unchanged (message at `day`, move `day` when in `next7`, `close()`), plus `setReturnTo({ kind: 'assign' })`. It never calls `onBack`: `AssignPanel` is already on the Giao bài tab, so closing shows the plan view and `onEditorChange(false)` brings back the header and tabs. This holds for a lesson or a member way in too ("A lesson assigned goes back to Giao bài").
- `assign.onError`: unchanged (editor stays, message at `form`).
- `remove`: `mutationFn: (v: { id: string; day: string }) => api.deleteAssignment(v.id)`; `onSuccess(_, v)`: `setConfirmDelete(null); close(); setReturnTo({ kind: 'assign' }); if (next7.includes(v.day)) setDay(v.day); setMessage({ at: 'day', text: 'Đã xóa bài.' });`. Callers pass `{ id: draft.editing.id, day: draft.editing.day }`; the error check becomes `remove.variables?.id === draft.editing?.id`.
- `save` (lesson): unchanged.

### Confirmations (the dialog JSX at the end of `AssignPanel` is unchanged)
| Dialog | Shown when | Keep button | Confirm does |
|---|---|---|---|
| `Bỏ bài đang soạn?` (new workout) / `Bỏ thay đổi?` (edit), `pending.kind === 'close'` | back control with `dirty` | `Tiếp tục soạn` / `Tiếp tục sửa`: dialog closes, editor as it was | `leave()` (was `close()`) |
| same titles, `pending.kind === 'open'` | `Giao cho` picks a target that already has a workout on the one chosen day, with `dirty` | same | `show(pending.next)`; `returnTo` unchanged |
| `Chép đè bài đang soạn?`, `pending.kind === 'copy'` | copy select with `handEdited` | same | `applyCopy(...)` unchanged |

No dialog on the bottom navigation (Q1). No dialog when going back from an untouched workout.

### UI: the editor screen (replaces the plan view; inside `ViewTabs`' content)
```
<form className="screen assign-form" aria-label="Soạn bài" onSubmit={…as today…}>
  <ActionButton type="button" className="btn ghost back" onClick={requestBack}>← {backLabel}</ActionButton>
  <div className="sec-h"><h2>{isEdit ? 'Sửa bài' : 'Bài mới'}</h2>{delete controls as today}</div>
  {remove error as today}
  <Panel as="section" className="card">
    {Giao cho … through the lesson-name block, as today, minus Hủy and the move buttons}
  </Panel>
</form>
```
- The `<h3>` becomes `<h2>` (it is the screen's heading); tests find it by role and name, so both levels match.
- Submit row: `<div className="row">` with only the primary button (`btn pri grow`, same label and `aria-describedby`). No `Hủy`.
- Rows: delete the two `↑`/`↓` `ActionButton`s inside `.assign-nums`. Row line 1 is the select and `×`; line 2 the numbers with their words.
- The bottom app navigation stays visible. The plan card, day card, `← Lịch`, `<h2>Giao bài</h2>` and the `Giao bài · Thư viện · Thành viên` list are not rendered.
- Loading: the editor only opens from a loaded plan view, or from a preset after `presetReady`, as today; a kept draft shown on mount uses the same queries (selects fill when they load, as today).
- Error: assign and lesson-save errors under the fields (`message.at === 'form'`), delete error under the heading, as today.
- Disabled: the primary button with its blocker sentence, as today.
- Unsaved input: kept on bottom-navigation changes until reload (`kept`); dropped only through the back dialog's confirm; reload drops it.

### UI: the plan view
As today minus the form and its scroll logic. After assigning or saving it shows the status in the day card; after going back with `returnTo.kind === 'assign'` it shows the kept `day`, no status.

### CSS (`apps/web/src/shared/styles/app.css`)
- Delete line 229 `.assign-nums .btn { flex: 0 0 44px; width: 44px; }` (only the move buttons used it; `×` is styled by `.assign-exercise .btn` and the grid column).
- No new rule: `.screen` already stacks the back control, heading and card with `--sp-4` gaps, and `.assign-form .field …` rules still match inside the form.

## Module map

| Part | Lane | Files (exclusive) | Imitate |
|---|---|---|---|
| FB-1 Editor screen | `[ui]` | `apps/web/src/features/assignments/AssignScreen.tsx`, `apps/web/src/features/assignments/MembersPanel.tsx`, `apps/web/src/features/assignments/assign.test.tsx`, `apps/web/src/shared/styles/app.css` | `LibraryPanel.tsx` `LessonLibrary` (back control + `sec-h` `h2`), `MembersPanel` `showProfile`/`onProfileChange` (reporting a sub-screen up) |
| FB-2 Domain cleanup | `[ui]` | `packages/domain/src/rows.ts`, `packages/domain/src/rows.test.ts` | the file itself |
| FB-3 Journeys and layout | `[e2e]` | `apps/web/e2e/journeys.spec.ts`, `apps/web/e2e/layout.spec.ts` | the existing tests in those files |
| FB-4 Prototype | `[proto]` | `prototype/index.html`, `demo/index.html` (generated) | the prototype's `vAssign`, `vMember`, `lgive`, `memassign`, `dclose` handlers |

`library.test.tsx`, `members.test.tsx`, `LibraryPanel.tsx`, `visual-parity.spec.ts`, `app-shell.spec.ts`, `App.tsx`, `AppShell.tsx`, `ViewTabs.tsx` and all `supabase/` files are unchanged (checked: `members.test.tsx` renders `AssignScreen` and only uses the Thành viên tab and profile; `app-shell.spec.ts` uses the lesson list's `← Giao bài`, which is still there).

### FB breakdown and waves
- **Wave 1**
  - FB-1 `[ui]` Editor screen. No dependency.
  - FB-4 `[proto]` Prototype. Edit and rebuild in wave 1; its `visual:compare` run needs FB-1 merged, so the TL runs FB-4's parity step after merging FB-1 (or FB-4 merges after FB-1 and runs it then).
- **Wave 2** (after FB-1 is merged into `change/separate-assign-editor`)
  - FB-2 `[ui]` Domain cleanup. Depends on FB-1: until `AssignScreen.tsx` stops importing `canMoveRow`/`moveRow`, deleting them breaks `npm run typecheck`.
  - FB-3 `[e2e]` Journeys and layout. Depends on FB-1 (the journeys exercise the new screen).

FB-4 details for the TL card:
- `vAssign`: when `ui.draft.open`, return only the editor screen: a back button (`data-act="dback"`, text `← Giao bài` / `← Giáo án` / `← {name}` from a new `ui.draft.back` = `'give' | 'lessons' | <member id>`), `sec-h` with `<h2>` `Bài mới`/`Sửa bài` and the delete controls, then the form card. Do not render `head`, `planGrid` or `dayCard` while open.
- `plancell`, `dedit`, `dr-give` set `back: 'give'`; `lgive` sets `back: 'lessons'`; `memassign` sets `back: <member id>`.
- `dback` (replaces `dclose`): asks with the existing pending dialog when unsaved; on leaving, `closeDraft()` then go to the target (`'give'` → stay on `#assign` with `asub = 'give'`; `'lessons'` → `location.hash = '#lessons'`; member → `ui.asub = 'team'; ui.viewMember = id`).
- `pdok` for a close: same leaving path as `dback`.
- Assign, save and `delok`: close and show Giao bài (`ui.asub = 'give'`, `ui.viewMember = null`, `location.hash = '#assign'`) on the workout's first day when it is in the next 7 days.
- Opening a workout keeps `ui.draft.date` (the day looked at) as it is; only assigning, saving and deleting move it.
- Remove the `Hủy` button, the `uprow` / `downrow` buttons and handlers.
- No sample-data change, so the seed `ver` stays 11.
- Then `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`, restart a hand-started :5183 preview, `npm run visual:compare -w @calis/web -- --workers=1`. The `assign-form` view (a `✓` cell) now shows the editor screen in both app and prototype.

## Test strategy

Every test file keeps its `// spec:` header. FB-1 rewrites the header of `assign.test.tsx`:
- drop "Rows can be moved", "Dropping unsaved work asks first", "Unsaved work is kept" and "Each workout of the day can be edited";
- add "The editor is a screen of its own", "Assigning goes back to Giao bài", "Going back from the editor", "Unsaved work survives another screen" and "Each workout of the day opens for editing", each with its tests.

New and renamed tests are titled with the exact scenario name. Fixture notes: TODAY is Thursday `2026-11-26`; the spec's "Friday 18" is `T6, 27/11` here, "Monday" is `T2, 30/11`, and "Leg day" is lesson `l2` (opens for `level:base` on `T6 27/11`).

### Scenario → test (`assign.test.tsx` unless noted)

| Requirement · Scenario | Test |
|---|---|
| Screen of its own · A plan cell opens the editor screen | **new**: `+` cell Trung cấp `T6, 27/11` → heading `Bài mới`, `Giao cho` = `level:mid`, `T6 27/11`; no `region` `Bài trong ngày`, no `group` `Kế hoạch`, no `tab` `Thư viện`, no heading `Giao bài` |
| Screen of its own · A day's edit opens the editor screen | **new**: `Sửa bài của Nhóm Trung cấp` → heading `Sửa bài`, `Nay 26/11`; no day card, no plan |
| Screen of its own · The day's select opens the editor screen | **new**: day select `member:minh` → heading `Bài mới`, `Giao cho` = `member:minh`, `Nay 26/11`; no day card |
| Screen of its own · A lesson opens the editor screen | **new**: Thư viện → `Mở thư viện giáo án` → second `Giao bài này` → form with `Đang dùng giáo án Leg day, sửa nếu cần.`; no `Giao bài này` button, no `tab` `Thư viện` |
| Screen of its own · A member opens the editor screen | **new**: first `assigned = assigned.filter((a) => a.id !== 'today-dong')`; Thành viên → `Xem hồ sơ Đông` → `Giao bài riêng` → heading `Bài mới`, `Giao cho` = `member:dong`; no `Giao bài riêng` button, no `tab` `Thành viên` |
| Assigning goes back · Assigning goes back to the day | **new**: `+` cell Trung cấp `T6, 27/11`, pick `pullup`, `Giao bài` → day card heading `T6, 27/11`, status `Đã giao bài cho Nhóm Trung cấp · T6, 27/11.`, no form, `tab` `Giao bài` visible |
| Assigning goes back · Saving goes back to the day | **new**: mock `assignWorkout` to replace `today-mid`'s first item with `item(1, 'pullup', 'Pull-up', 5, 6)` in `assigned` and resolve `1`; `Sửa bài của Nhóm Trung cấp`, first `Số hiệp` → `5`, `Lưu thay đổi` → heading `Hôm nay`, status `Đã lưu bài của Nhóm Trung cấp.`, entry text contains `Pull-up 5 × 6` |
| Assigning goes back · A lesson assigned goes back to Giao bài | **new**: Leg day from the library → `Giao bài` → `tab` `Giao bài` has `aria-selected="true"`, day card heading `T6, 27/11`, status `Đã giao bài cho Nhóm Nền tảng · T6, 27/11.`, no `Mở thư viện giáo án` |
| Assigning goes back · Assigning beyond the plan's week | **new**: `+` cell Trung cấp `T6, 27/11`, pick `pullup`, `+ Giao thêm ngày khác`, tap `T6 27/11` (off), tap `T2 7/12` (on), `Giao bài` → `assignWorkout` called with `['2026-12-07']`; heading `Hôm nay`; status `Đã giao bài cho Nhóm Trung cấp · T2, 07/12.` |
| Assigning goes back · A failed assign stays in the editor | **rewrite** "shows server errors in the editor": also type a note; after the rejection the form is still there, `rows()` = `['pullup']`, the note is kept, the reason shows, no day card |
| Going back · Back to the day looked at | **new**: push `{ ...TODAY_MID, id: 'fri-mid', day: '2026-11-27' }`; tap `T6, 27/11`; `Sửa bài của Nhóm Trung cấp`; `← Giao bài` → no dialog, heading `T6, 27/11`, entry `Nhóm Trung cấp` present, `assignWorkout` not called |
| Going back · Back to the library | **new**: Leg day from the library; `← Giáo án` → no dialog, heading `Giáo án`, `Giao bài này` buttons shown, `assignWorkout` not called; then `tab` `Giao bài` → plan view, no form (Decision 3) |
| Going back · Back to the member | **new**: Thành viên → `Xem hồ sơ Đông` → `Giao bài riêng`; `← Đông` → no dialog, heading `Đông`, buttons `Giao bài riêng` and `← Thành viên` shown, `assignWorkout` not called |
| Survives another screen · Another screen | **rewrite** "after another screen, the workout being written, its unsaved changes and the day looked at are all still there": `Screens`; `+` cell, type note; `Sang Lịch`; `Về Giao bài` → form with the note, no day card; `← Giao bài` → dialog `Bỏ bài đang soạn?` (still unsaved). Remove the day-tap step |
| Survives another screen · A link from Lịch | **rewrite** "a link from Lịch shows its own day…": after `Về Giao bài` with `#assign/2026-11-30`, the form keeps the note; `← Giao bài` → `Bỏ bài này` → heading `T2, 30/11` |
| Survives another screen · The day looked at stays | **new**: `Screens`; tap `T7, 28/11`; `Sang Lịch`; `Về Giao bài` → heading `T7, 28/11`, no form |
| Survives another screen · Days that passed | **rename** "days that passed while the leader was away drop out…" (body unchanged) |
| Survives another screen · Reloading drops the workout | **new**: `const first = renderWithQuery(<AssignScreen />)`, `+` cell, type note, `first.unmount()`; `renderWithQuery(<AssignScreen />)` again (a new query client is a reload) → plan shown, no form |
| Opens for editing · Every workout has its edit | **rename** 'each workout of the day has "Sửa" and no delete…' |
| Opens for editing · A level's workout | **rename** '"Sửa" on a group's workout opens it for editing with its note'; add: no day card |
| Opens for editing · A personal workout | **rename** '"Sửa" on a personal workout saves it…' (its `dayCard()` status check stays valid) |
| Opens for editing · Assigned by mistake | **rename** "a workout assigned by mistake is deleted through "Sửa"…" (stays valid: delete returns to the day card) |
| Opens only for a chosen workout · Looking at a day / The day's targets / Everyone rests | existing |
| Opens only for a chosen workout · Tapping a day in the plan | **rewrite**: push `fri-mid` (above); tap `T6, 27/11` → heading `T6, 27/11`, entry `Nhóm Trung cấp`; `screen.queryByRole('heading', { name: 'Bài mới' })` and `… 'Sửa bài'` are null; no form |
| Deleting · Deleting asks first | **rewrite + rename** 'deleting asks in the editor…': after `Xác nhận xóa`, heading `Hôm nay`, status `Đã xóa bài.`, no form |
| Deleting · Nothing to delete | **rewrite + rename** "only an assigned workout open as itself can be deleted…": `+` cell → no `Xóa bài…`; `← Giao bài` (no dialog); `✓` cell Trung cấp `T5, 26/11`; `Giao cho` → `member:minh` → no `Xóa bài…` |
| Deleting · A personal workout deleted / Someone else deletes | existing, `supabase/tests/workouts.test.ts` |
| Closing or copying · Closing a new workout not assigned | **rewrite**: `Hủy` → `← Giao bài`; the rest as today |
| Closing or copying · Closing changes not saved | **rewrite**: `← Giao bài` → `Bỏ thay đổi` → no form, heading `Hôm nay`, entry `Nhóm Trung cấp` still shows `Pull-up 4 × 6`, `assignWorkout` not called |
| Closing or copying · Closing an untouched workout | **rewrite**: `← Giao bài` → no dialog, no form, day card shown |
| Closing or copying · Copying over rows changed by hand / Copying over an earlier copy | existing |

**Other existing tests to edit in `assign.test.tsx`:**
- "a personal workout is for the person the leader picks…": the `Hủy` click becomes `← Giao bài`.
- The `describe` titled `'AssignScreen · closing, copying and moving rows'` becomes `'AssignScreen · going back and copying'`.

**Tests deleted (REMOVED scenarios):**
- `Moving a row up`, `The ends of the list`, `A moved row is an unsaved change`.
- `opening another workout over unsaved changes asks before dropping them` (Changes not saved).
- `dropping a new workout over several days says how many, and "Tiếp tục soạn" keeps it` (A new workout not assigned; its check lives on in "Closing a new workout not assigned").
- `switching between untouched workouts does not ask` (No changes).
- `a lesson from Thư viện over unsaved work asks first…` (A lesson from the library).
- `"Giao bài riêng" for the member being written keeps the changes; for someone else it asks first` (The same member again).
- `looking at another day keeps the workout being written and its day` (Another day).
- `"Sửa" over a new workout being written asks first…` and `"Sửa" on the workout already open asks nothing…` (Another workout is being written, The workout already open).
- `packages/domain/src/rows.test.ts`: the `canMoveRow` and `moveRow` describes (9 tests) and the header lines `Moving a row up` / `The ends of the list` (FB-2).

**Unchanged and still valid** (checked against the new flow): the rest of `planning`, `new workout`, `editing` and `from the other tabs`, "Thư viện and back keeps the day the leader picked…", `Invite code`, `library.test.tsx`, `members.test.tsx`.

### E2E (FB-3)
- `journeys.spec.ts` "leader assigns from the weekly plan and can remove the assigned workout": after `open.click()` assert `plan` has count 0; after assigning assert `plan` visible again. Header adds `A plan cell opens the editor screen; Assigning goes back to the day; Deleting asks first`.
- `journeys.spec.ts` "a half-written workout waits while the leader looks at the library and the calendar" → rename `a half-written workout waits while the leader looks at the calendar`: remove the Thư viện steps (unreachable); assert `page.getByRole('tab', { name: 'Thư viện' })` has count 0 while the form is open; Lịch → link `Giao bài · hôm nay` → note kept; `Giao bài` → status, then the `Kế hoạch` group is visible. Header: `Another screen; A link from Lịch; Assigning goes back to the day; An empty workout cannot be assigned`.
- `journeys.spec.ts` "leader edits a member's own workout…": unchanged (save returns to the day card it checks).
- `layout.spec.ts`: the `Giao bài, soạn bài` steps still work. Header line becomes `// spec: specs/workout-assignment/spec.md — Exercise rows say what their numbers mean; The editor is a screen of its own`. Add one entry `['Giao bài, soạn bài từ giáo án', 'Phi Le', 'assign', [press('Thư viện'), async (p) => { await p.getByRole('button', { name: 'Mở thư viện giáo án' }).click(); }, async (p) => { await p.getByRole('button', { name: 'Giao bài này' }).first().click(); }]]` so the `← Giáo án` control is measured at 360px.

### Commands
- FB-1: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx src/features/assignments/members.test.tsx`, then `npm test -w @calis/web` and `npm run typecheck`.
- FB-2: `npm test -w @calis/domain` and `npm run typecheck`.
- FB-3: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts layout.spec.ts`.
- FB-4: `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`, `npm run visual:compare -w @calis/web -- --workers=1` (after FB-1 is merged).
- Integration: `npm run check`, then the full `npm run e2e -w @calis/web -- --workers=1`.

## Labels for `docs/ui-spec.md` §5 (TL updates at close; not edited here)
- Ways in: add "each opens the editor screen in place of Giao bài; the header and the `Giao bài · Thư viện · Thành viên` list are hidden; the bottom navigation stays".
- Editor: heading `Bài mới` / `Sửa bài` is the screen's `h2`; above it the back control `← Giao bài`, `← Giáo án` or `← {tên thành viên}`, by where the editor was opened. No `Hủy`. After assigning, saving or deleting, Giao bài shows the workout's first day (when in the 7 days) with its status.
- Rows: drop `↑` `↓` (`Chuyển dòng n lên` / `xuống`).
- Dropping unsaved work: asked by the back control (not `Hủy`) and by `Giao cho` switching to a target that already has a workout; never by the bottom navigation.

## Risks / Trade-offs
- [The draft reappears after going back to Thư viện or Thành viên] → Decision 3 writes `kept` before `onBack`; "Back to the library" asserts the Giao bài tab shows no form afterwards.
- [A flash of the tabs when a kept draft is shown on mount] → `useLayoutEffect` for `onEditorChange`.
- [The browser's back button leaves the app's hash screen, not the editor] → unchanged from today (the editor never had a URL); the in-app back control is the documented way. Not in scope.
- [The leader cannot glance at other days while writing] → accepted by the stakeholder (decision file, "Cost").
- [The member's profile re-renders the list for a frame if `memberSchedules` is not cached] → it was loaded to open the profile, so React Query serves it from cache.

## Migration Plan
Client-only. No data migration, no backwards-compatibility concern (no stored client state survives a reload). Rollback: revert the change's merge commit.
