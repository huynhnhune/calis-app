# FB-1 · Editor screen
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none

## Goal
The workout editor (`Bài mới` / `Sửa bài`) opens as a screen of its own in place of Giao bài, has a back control that names where it returns to, loses `Hủy` and the `↑` `↓` buttons, and every assign, save or delete goes back to Giao bài.

## Scenarios (test names, exact)
Every test title is the scenario name below (or the existing test title where the card says "existing"). Titles of rewritten tests: see "Test table". Requirement headers in `// spec:` as in Step 1.
- A plan cell opens the editor screen (specs/workout-assignment/spec.md)
- A day's edit opens the editor screen
- The day's select opens the editor screen
- A lesson opens the editor screen
- A member opens the editor screen
- Assigning goes back to the day
- Saving goes back to the day
- A lesson assigned goes back to Giao bài
- Assigning beyond the plan's week
- A failed assign stays in the editor
- Back to the day looked at
- Back to the library
- Back to the member
- Another screen
- A link from Lịch
- The day looked at stays
- Days that passed
- Reloading drops the workout
- Every workout has its edit
- A level's workout
- A personal workout
- Assigned by mistake
- Tapping a day in the plan
- Deleting asks first
- Nothing to delete
- Closing a new workout not assigned
- Closing changes not saved
- Closing an untouched workout

## Contract (copied from `design.md`; read `design.md` Decisions 1–7 and "Test strategy" if anything is unclear)
No database, API, RPC or fake-API change. `api.assignWorkout`, `api.deleteAssignment`, `api.saveLesson` are called as today.

### `AssignScreen.tsx`
Export `type ReturnTo = { kind: 'assign' } | { kind: 'library' } | { kind: 'member'; member: string }` at module scope, above `AssignScreen`.

`AssignScreen` state: `tab` (`'assign'`), `showLessons` (false), `profile: string | null` (null; replaces `memberProfile: boolean`), `preset` (`{}`), `editorOpen: boolean` (false).
- `openAssign(value)`: `setShowLessons(false); setProfile(null); setPreset(value); setTab('assign')`.
- `goBack(to: ReturnTo)`: `setEditorOpen(false); setPreset({});` then `library` → `setShowLessons(true); setTab('library')`; `member` → `setProfile(to.member); setTab('members')`; `assign` → nothing more.
- Render: `← Lịch` and `<h2>Giao bài</h2>` only when `!showLessons && profile === null && !editorOpen`. `ViewTabs … hideList={showLessons || profile !== null || editorOpen}`. `<AssignPanel preset={preset} userId={me.data.id} visit={visit} onEditorChange={setEditorOpen} onBack={goBack} />`. `<MembersPanel initialProfile={profile} onProfileChange={setProfile} onAssign={(member) => openAssign({ member })} />`. `LibraryPanel` unchanged.

### `MembersPanel.tsx`
Props: `{ onAssign?: (member: string) => void; onProfileChange?: (member: string | null) => void; initialProfile?: string | null }`. `const [open, setOpen] = useState<string | null>(initialProfile ?? null);`. `showProfile(id)` calls `onProfileChange?.(id)` (the id, not a boolean). `MemberDetailView`'s `← Thành viên` still calls `showProfile(null)`. Nothing else changes.

### `AssignPanel` (inside `AssignScreen.tsx`)
Props: `{ preset; userId; visit; onEditorChange: (open: boolean) => void; onBack: (to: ReturnTo) => void }`.
- `Kept` gains `returnTo: ReturnTo`. New state `const [returnTo, setReturnTo] = useState<ReturnTo>(left?.returnTo ?? { kind: 'assign' });`; the `kept` effect stores it (add it to the object and the dependency list).
- Removed: `form` ref, `openKey`, `scrolledTo` and its effect, `sameDraft`, `request`, `requestClose`, the `canMoveRow`/`moveRow` imports and their two buttons.
- `show(next)`: as today **without** `if (next7.includes(...)) setDay(...)` (opening a workout does not move the day looked at).
- `openEditor(next: Draft, from: ReturnTo)`: `setReturnTo(from); show(next); document.body.scrollIntoView?.();`
- `leave()`: `kept.set(qc, { userId, visit, day, draft: null, pristine: '', moreDays: false, lessonName: null, returnTo: { kind: 'assign' } }); const to = returnTo; close(); setMessage(null); setConfirmDelete(null); setReturnTo({ kind: 'assign' }); onBack(to); document.body.scrollIntoView?.();` Why the `kept.set` first: going back to Thư viện or Thành viên unmounts `AssignPanel` in the same batch, so its `kept` effect never sees `draft: null` and the dropped draft would reappear (Decision 3).
- `requestBack()`: `if (dirty) setPending({ kind: 'close' }); else leave();`
- `close()`: unchanged.
- `useLayoutEffect(() => onEditorChange(Boolean(draft)), [Boolean(draft)])` (`useLayoutEffect` from `react`; keeps the tabs from flashing).
- `backLabel`: `returnTo.kind === 'library' ? 'Giáo án' : returnTo.kind === 'member' ? memberName(returnTo.member) : 'Giao bài'`.
- Ways in (no draft open at that moment, so never `replace`):
  - plan cell `✓`/`+`: `openEditor(draftFor(\`level:${level}\`, d, { editing: existing }), { kind: 'assign' })`
  - `Sửa`: `openEditor(draftFor(assignmentTarget(a), a.day, { editing: a }), { kind: 'assign' })`
  - day select `+ Giao bài cho…`: `openEditor(draftOn(e.target.value, day), { kind: 'assign' })`; the select renders when `anyoneTrains` (drop `!draft &&`)
  - preset member: `openEditor(draftFor(target, d, { editing: … }), { kind: 'member', member: preset.member })` (target and day rule unchanged)
  - preset lesson: `openEditor(draftFor(…, { lesson: preset.lesson }), { kind: 'library' })` (slot rule unchanged)
- `replace` stays only for the `Giao cho` select inside the editor (a target that already has a workout that day), with its `Bỏ bài đang soạn?` / `Bỏ thay đổi?` dialog.
- `assign.onSuccess`: unchanged, plus `setReturnTo({ kind: 'assign' })`. It never calls `onBack` (already on the Giao bài tab). `assign.onError`: unchanged.
- `remove`: `mutationFn: (v: { id: string; day: string }) => api.deleteAssignment(v.id)`; `onSuccess(_, v)`: `setConfirmDelete(null); close(); setReturnTo({ kind: 'assign' }); if (next7.includes(v.day)) setDay(v.day); setMessage({ at: 'day', text: 'Đã xóa bài.' });`. Callers pass `{ id: draft.editing.id, day: draft.editing.day }`; the error check becomes `remove.variables?.id === draft.editing?.id`.
- Dialog `pending.kind === 'close'`: Confirm calls `leave()` (was `close()`). `pending.kind === 'open'`: Confirm calls `show(pending.next)`, `returnTo` unchanged. `copy` dialog unchanged. The dialog JSX is unchanged.
- No dialog on the bottom navigation. No dialog when going back from an untouched workout.
- A lesson from Thư viện (`preset.lesson`) opens the editor with no unsaved-work check, on purpose (TL decision, checked in the code): a workout being written and Thư viện can never be on screen together. While the editor is open `ViewTabs` is hidden (`hideList`), so neither the `Thư viện` nor the `Thành viên` tab can be reached; a draft kept after a bottom-tab change comes back as the editor (tabs hidden again); and `leave()` clears the kept draft before going back to Thư viện or Thành viên. So `preset.lesson` never meets an unsaved draft, and the old test "a lesson from Thư viện over unsaved work asks first…" is deleted for that reason. Do not add a check, and do not add the dialog back.

### The editor screen (replaces the plan view; `AssignPanel` returns `draft ? editor : plan view`, never both)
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
- The old `<h3>` heading becomes the `<h2>` above.
- Submit row: `<div className="row">` with only the primary button (`btn pri grow`, same label and `aria-describedby`). No `Hủy`.
- Rows: delete the two `↑`/`↓` buttons inside `.assign-nums`. Line 1 is the select and `×`; line 2 the numbers with their words.
- Not rendered while the editor is open: plan card, day card, `← Lịch`, `<h2>Giao bài</h2>`, the `Giao bài · Thư viện · Thành viên` list. The bottom app navigation stays.
- Errors (assign, lesson save under the fields; delete under the heading) and the disabled primary button with its blocker sentence: as today.

### CSS (`apps/web/src/shared/styles/app.css`)
Delete line ~229 `.assign-nums .btn { flex: 0 0 44px; width: 44px; }` (only the move buttons used it). No new rule.

## Files
Create: none · Edit: `apps/web/src/features/assignments/AssignScreen.tsx`, `apps/web/src/features/assignments/MembersPanel.tsx`, `apps/web/src/features/assignments/assign.test.tsx`, `apps/web/src/shared/styles/app.css` · Touch nothing else (not `packages/domain/`: FB-2 deletes `canMoveRow`/`moveRow` after this FB is merged; not `library.test.tsx`, `members.test.tsx`, `LibraryPanel.tsx`, `App.tsx`, `AppShell.tsx`, `ViewTabs.tsx`).

## Pattern to follow
`LibraryPanel.tsx` `LessonLibrary` (back control `btn ghost back` + `sec-h` with `h2`). `MembersPanel.tsx` `showProfile`/`onProfileChange` (a sub-screen reporting up to `AssignScreen`).

## Test table (`assign.test.tsx`)
Fixture notes: TODAY is Thursday `2026-11-26`; the spec's "Friday 18" is `T6, 27/11` here, "Monday" is `T2, 30/11`, "Leg day" is lesson `l2` (opens for `level:base` on `T6 27/11`). A `fri-mid` fixture: `{ ...TODAY_MID, id: 'fri-mid', day: '2026-11-27' }`.

| Scenario | Test (new / rewrite / rename) |
|---|---|
| A plan cell opens the editor screen | **new**: `+` cell Trung cấp `T6, 27/11` → heading `Bài mới`, `Giao cho` = `level:mid`, `T6 27/11`; no `region` `Bài trong ngày`, no `group` `Kế hoạch`, no `tab` `Thư viện`, no heading `Giao bài` |
| A day's edit opens the editor screen | **new**: `Sửa bài của Nhóm Trung cấp` → heading `Sửa bài`, `Nay 26/11`; no day card, no plan |
| The day's select opens the editor screen | **new**: day select `member:minh` → heading `Bài mới`, `Giao cho` = `member:minh`, `Nay 26/11`; no day card |
| A lesson opens the editor screen | **new**: Thư viện → `Mở thư viện giáo án` → second `Giao bài này` → form with `Đang dùng giáo án Leg day, sửa nếu cần.`; no `Giao bài này` button, no `tab` `Thư viện` |
| A member opens the editor screen | **new**: first `assigned = assigned.filter((a) => a.id !== 'today-dong')`; Thành viên → `Xem hồ sơ Đông` → `Giao bài riêng` → heading `Bài mới`, `Giao cho` = `member:dong`; no `Giao bài riêng` button, no `tab` `Thành viên` |
| Assigning goes back to the day | **new**: `+` cell Trung cấp `T6, 27/11`, pick `pullup`, `Giao bài` → day card heading `T6, 27/11`, status `Đã giao bài cho Nhóm Trung cấp · T6, 27/11.`, no form, `tab` `Giao bài` visible |
| Saving goes back to the day | **new**: mock `assignWorkout` to replace `today-mid`'s first item with `item(1, 'pullup', 'Pull-up', 5, 6)` in `assigned` and resolve `1`; `Sửa bài của Nhóm Trung cấp`, first `Số hiệp` → `5`, `Lưu thay đổi` → heading `Hôm nay`, status `Đã lưu bài của Nhóm Trung cấp.`, entry text contains `Pull-up 5 × 6` |
| A lesson assigned goes back to Giao bài | **new**: Leg day from the library → `Giao bài` → `tab` `Giao bài` has `aria-selected="true"`, day card heading `T6, 27/11`, status `Đã giao bài cho Nhóm Nền tảng · T6, 27/11.`, no `Mở thư viện giáo án` |
| Assigning beyond the plan's week | **new**: `+` cell Trung cấp `T6, 27/11`, pick `pullup`, `+ Giao thêm ngày khác`, tap `T6 27/11` (off), tap `T2 7/12` (on), `Giao bài` → `assignWorkout` called with `['2026-12-07']`; heading `Hôm nay`; status `Đã giao bài cho Nhóm Trung cấp · T2, 07/12.` |
| A failed assign stays in the editor | **rewrite** "shows server errors in the editor": also type a note; after the rejection the form is still there, `rows()` = `['pullup']`, the note is kept, the reason shows, no day card |
| Back to the day looked at | **new**: push `fri-mid`; tap `T6, 27/11`; `Sửa bài của Nhóm Trung cấp`; `← Giao bài` → no dialog, heading `T6, 27/11`, entry `Nhóm Trung cấp` present, `assignWorkout` not called |
| Back to the library | **new**: Leg day from the library; `← Giáo án` → no dialog, heading `Giáo án`, `Giao bài này` buttons shown, `assignWorkout` not called; then the library's own `← Giao bài` (the tabs are hidden while the lesson list is open, so `tab` `Giao bài` cannot be clicked yet), then `tab` `Giao bài` → plan view, no form (checks Decision 3) |
| Back to the member | **new**: Thành viên → `Xem hồ sơ Đông` → `Giao bài riêng`; `← Đông` → no dialog, heading `Đông`, buttons `Giao bài riêng` and `← Thành viên` shown, `assignWorkout` not called |
| Another screen | **rewrite** "after another screen, the workout being written, its unsaved changes and the day looked at are all still there": use `Screens`; `+` cell, type note; `Sang Lịch`; `Về Giao bài` → form with the note, no day card; `← Giao bài` → dialog `Bỏ bài đang soạn?` (still unsaved). Remove the day-tap step |
| A link from Lịch | **rewrite** "a link from Lịch shows its own day…": after `Về Giao bài` with `#assign/2026-11-30`, the form keeps the note; `← Giao bài` → `Bỏ bài này` → heading `T2, 30/11` |
| The day looked at stays | **new**: `Screens`; tap `T7, 28/11`; `Sang Lịch`; `Về Giao bài` → heading `T7, 28/11`, no form |
| Days that passed | **rename** "days that passed while the leader was away drop out…" (body unchanged) |
| Reloading drops the workout | **new**: `const first = renderWithQuery(<AssignScreen />)`, `+` cell, type note, `first.unmount()`; `renderWithQuery(<AssignScreen />)` again (a new query client is a reload) → plan shown, no form |
| Every workout has its edit | **rename** 'each workout of the day has "Sửa" and no delete…' |
| A level's workout | **rename** '"Sửa" on a group's workout opens it for editing with its note'; add: no day card |
| A personal workout | **rename** '"Sửa" on a personal workout saves it…' (its `dayCard()` status check stays valid) |
| Assigned by mistake | **rename** "a workout assigned by mistake is deleted through "Sửa"…" |
| Tapping a day in the plan | **rewrite**: push `fri-mid`; tap `T6, 27/11` → heading `T6, 27/11`, entry `Nhóm Trung cấp`; `queryByRole('heading', { name: 'Bài mới' })` and `… 'Sửa bài'` are null; no form |
| Deleting asks first | **rewrite + rename** 'deleting asks in the editor…': after `Xác nhận xóa`, heading `Hôm nay`, status `Đã xóa bài.`, no form |
| Nothing to delete | **rewrite + rename** "only an assigned workout open as itself can be deleted…": `+` cell → no `Xóa bài…`; `← Giao bài` (no dialog); `✓` cell Trung cấp `T5, 26/11`; `Giao cho` → `member:minh` → no `Xóa bài…` |
| Closing a new workout not assigned | **rewrite**: `Hủy` → `← Giao bài`; the rest as today |
| Closing changes not saved | **rewrite**: `← Giao bài` → `Bỏ thay đổi` → no form, heading `Hôm nay`, entry `Nhóm Trung cấp` still shows `Pull-up 4 × 6`, `assignWorkout` not called |
| Closing an untouched workout | **rewrite**: `← Giao bài` → no dialog, no form, day card shown |

Also edit: "a personal workout is for the person the leader picks…": the `Hủy` click becomes `← Giao bài`. The `describe` titled `'AssignScreen · closing, copying and moving rows'` becomes `'AssignScreen · going back and copying'`.

Delete these tests (their scenarios were removed): `Moving a row up`, `The ends of the list`, `A moved row is an unsaved change`; "opening another workout over unsaved changes asks before dropping them"; "dropping a new workout over several days says how many, and "Tiếp tục soạn" keeps it"; "switching between untouched workouts does not ask"; "a lesson from Thư viện over unsaved work asks first…"; ""Giao bài riêng" for the member being written keeps the changes; for someone else it asks first"; "looking at another day keeps the workout being written and its day"; ""Sửa" over a new workout being written asks first…"; ""Sửa" on the workout already open asks nothing…".

Keep unchanged: Looking at a day, The day's targets, Everyone rests, Copying over rows changed by hand, Copying over an earlier copy, the rest of `planning`, `new workout`, `editing`, `from the other tabs`, "Thư viện and back keeps the day the leader picked…", `Invite code`.

## Steps
1. Edit `assign.test.tsx` per the table above and rewrite its `// spec:` header: drop the requirements "Rows can be moved", "Dropping unsaved work asks first", "Unsaved work is kept", "Each workout of the day can be edited"; add "The editor is a screen of its own", "Assigning goes back to Giao bài", "Going back from the editor", "Unsaved work survives another screen", "Each workout of the day opens for editing", each with its test names. Run `npm test -w @calis/web -- src/features/assignments/assign.test.tsx`; the new and rewritten tests must fail, and you must see them fail. Commit: `test(FB-1): editor screen scenarios`
2. Implement the Contract (`AssignScreen.tsx`, `MembersPanel.tsx`, `app.css`) until `assign.test.tsx` and `members.test.tsx` are green. Do not weaken or delete any assertion to get green. Run the type check. Commit: `feat(FB-1): editor on its own screen`
3. Hand check: `npm start` (in the background; stop it by task, never `pkill -f vite`), open Giao bài at 360px: tap a `+` cell (editor replaces the plan, no `Hủy`, no `↑` `↓`), tap `← Giao bài`.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx src/features/assignments/members.test.tsx` · Before handing back also `npm test -w @calis/web` and `npm run typecheck`.

## Acceptance (QE checks each line)
- [ ] Only the four files in "Files" changed; test commit comes before the feat commit
- [ ] Each test title equals its scenario name above; the `// spec:` header lists the five new requirements and not the four old ones; no `.skip`/`.only`; no weakened assertion
- [ ] A plan cell, `Sửa`, the day select, a lesson and a member's `Giao bài riêng` each open the editor in place of Giao bài: no plan, day card, `← Lịch`, `Giao bài` heading or `Giao bài · Thư viện · Thành viên` list; the bottom navigation stays
- [ ] The back control reads `← Giao bài`, `← Giáo án` or `← {member}` by where the editor was opened and returns there; it asks `Bỏ bài đang soạn?` / `Bỏ thay đổi?` only when unsaved
- [ ] Assign, save and delete land on the Giao bài tab with the day card and its status; a failed assign keeps the editor, rows and note
- [ ] After `← Giáo án`, the library's own `← Giao bài`, then the Giao bài tab, no editor shows (kept draft was cleared)
- [ ] The draft survives Lịch and back; it does not survive a new query client
- [ ] No `Hủy` button and no `↑` `↓` buttons anywhere; no `canMoveRow`/`moveRow` import in `AssignScreen.tsx` (the helpers themselves are still in `packages/domain` until FB-2)
- [ ] `npm test -w @calis/web` and `npm run typecheck` pass
- [ ] qe-2 looked at the editor screen at 320, 360, 768 and 1280px, light and dark, with screenshots opened; the back control and primary button are at least 44px tall

## Rules that apply
- `docs/ui-spec.md` §3: everything tappable at least 44px tall, adjacent buttons 8px apart; spacing and radii from tokens; no new colour.
- Business rules stay in the database; this FB adds none to the client.
- `Hủy` is removed by the PO's recommendation (design.md, Q3); the stakeholder was not asked about it. Do not add it back. The `↑` `↓` removal is the stakeholder's own request.
- Tests carry their scenario's exact name. Never `pkill -f vite`. Database tests are not part of this FB.
