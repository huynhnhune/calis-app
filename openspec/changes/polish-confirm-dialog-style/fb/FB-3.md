# FB-3 · Photo dialog: the owner's two buttons in the footer, equal width
Dev: dev-1 · QE: qe-2 · Wave: 2 (fix round after the integration QE) · Lane: [ui] · Tasks: 1.1, 1.2 (fix round on group 1) · Depends on: FB-1 (merged)

## Goal
In `Ảnh phóng to`, the owner's `Xóa ảnh` (or the leader's `Gỡ ảnh bìa`) and `Đóng` are the two equal-width 48px buttons of the `ConfirmDialog` footer, not a separate button in the body.

## Scenarios (test names, exact)
None owned (looks only; no spec delta). No test is added or changed. Guard: the e2e step `Ảnh phóng to` in `apps/web/e2e/journeys.spec.ts` line 179 only checks that the dialog is visible; `assign.test.tsx` does not use this dialog.

## Cause (read, not guessed)
`apps/web/src/shared/PhotoParts.tsx` line 44 renders `Xóa ảnh` / `Gỡ ảnh bìa` as an `ActionButton` inside the dialog **body**. The `ConfirmDialog` footer then holds only `Đóng`, so the integration QE saw two buttons of 83px and 254px at 320px (not a grid). Only `PhotoDialog` (this file) is concerned; `ConfirmDialog.tsx` is correct and stays untouched.

## Contract
`PhotoDialog` passes the delete action through `ConfirmDialog`'s existing props, so the footer grid does the layout:
- First state (`confirm` false), when `canDelete`: `onConfirm={() => setConfirm(true)}`, `confirmLabel={photo.kind === 'cover' ? 'Gỡ ảnh bìa' : 'Xóa ảnh'}`, `cancelLabel="Đóng"`. The body button of line 44 is removed. Result: `Đóng` (left) and `Xóa ảnh` (right, danger), equal width.
- Second state (`confirm` true): as today: `onConfirm={() => remove.mutate()}`, `confirmLabel="Xác nhận xóa"`, the cancel button has its default label `Hủy`, the text `Ảnh sẽ bị gỡ khỏi nhóm.` shows.
- Not `canDelete` (not the owner): `onConfirm` is undefined: one full-width `Đóng`, as today.
- Keep: the title, the owner name line, the image, the caption, the error line, `loading={remove.isPending}`, the mutation and `onSuccess`. `ConfirmDialog`'s prop API does not change.
- Tip: compute `onConfirm` and `confirmLabel` before the `return`, for example `const askDelete = canDelete && !confirm;`.

## Files
Edit: `apps/web/src/shared/PhotoParts.tsx`. Touch nothing else (not `ConfirmDialog.tsx`, not `app.css`, no test).

## Pattern to follow
`ConfirmDialog.tsx` (its footer grid, `cancelLabel` and `confirmLabel` props) and its other callers: `ProfileScreen.tsx` line 226, `AssignScreen.tsx` line 541.

## Prototype
Checked: the prototype has no same dialog. Its photo view is the `.lightbox` (`prototype/index.html` lines 237–240 and 1872–1874): a dark full-screen viewer with `.btn.sm` buttons in a `.row`, `Xóa ảnh` / `Gỡ ảnh nhóm` deleting at once with no confirm step. It never used the `.modal` look, so there is no `[proto]` line in this card. Whether the app's photo view should look like the prototype's lightbox is a separate question for the stakeholder; this card does not touch it.

## Steps
1. No red test (looks only). Run the e2e guard once if the machine is quiet; at least run the type check first: `npm run typecheck`.
2. Edit per the Contract. Commit once: `feat(FB-3): photo dialog puts delete and close in the dialog footer`
3. Run `npm run typecheck`, then `npm run e2e -w @calis/web -- --workers=1 -g "Ảnh phóng to"` is not a test name, so run the journey file's album step instead: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts` (about 30 s; stop if the Mac is busy and say so). Then look with `npm start` in the background (http://localhost:5173, trial mode), at 320, 360 and 768px, light and dark, opening each screenshot:
   - Group → Album → a photo of your own (switch the user to the owner, for example Leo): `Đóng` and `Xóa ảnh`, equal width; tap `Xóa ảnh` → `Ảnh sẽ bị gỡ khỏi nhóm.` with `Hủy` and `Xác nhận xóa`, equal width;
   - the same photo as another member: one full-width `Đóng`;
   - the leader on the cover photo (`Gỡ ảnh bìa`), if it is reachable.
   Stop the server by its task, never `pkill -f vite`.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Type check: `npm run typecheck` · E2E guard: `npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts`

## Acceptance (QE checks each line)
- [ ] Only `PhotoParts.tsx` changed; one `feat(FB-3)` commit; no test file edited, no `.skip`/`.only`
- [ ] Owner, first state: `Đóng` (left) and `Xóa ảnh` (right) are the same width and 48px tall at 320, 360 and 768px, light and dark; `Xóa ảnh` has danger text and border; no button sits in the body
- [ ] Owner, after `Xóa ảnh`: `Ảnh sẽ bị gỡ khỏi nhóm.` with `Hủy` and `Xác nhận xóa`, equal width; `Xác nhận xóa` deletes the photo and closes; `Hủy` closes without deleting
- [ ] Not the owner: a single full-width `Đóng`; no delete button anywhere
- [ ] The image stays inside the dialog; no horizontal scroll
- [ ] The type check is green and the e2e `journeys.spec.ts` is green (or its timeout is reported as load, not a verdict)
- [ ] Screenshots opened by the QE

## Rules that apply
- docs/ui-spec.md §3: tappable at least 44px (here 48px). Business rules are not touched: who may delete a photo stays in `canDelete`, which this card does not change.
- Words and handlers stay; the only visible change is that `Xóa ảnh` moves from the body into the footer beside `Đóng`.
- Start servers in the background and stop them by task.
