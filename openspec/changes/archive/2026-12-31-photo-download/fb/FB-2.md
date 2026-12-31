# FB-2 · Tải về button in the enlarged photo view
Dev: dev-3 · QE: qe-2 · Wave: 2 · Lane: [ui] (plus one line in `Info.plist`) · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: FB-1
## Goal
`PhotoDialog` shows the resized note and a `Tải về` button for album and session photos, with its pending, error and no-double-tap states, and never for the cover or challenge photos; the iOS shell gets its Photos permission text.
## Scenarios (test names, exact)
- Member downloads another member's album photo (specs/community/spec.md) · new
- Member downloads a session photo from Bảng tin · new
- Enlarged view says the download is resized · new
- Download after the photo link expired · new
- Owner sees download and delete as separate buttons · new
- Downloading never deletes · new
- Download without network shows a message · new
- Download of a photo deleted meanwhile · new
- Download cannot be started twice at once · new
- Challenge photos offer no download · already holds (the old code has no `Tải về`; its test may be green before the feat)
- Group cover view has no download · already holds (same)
(`Download on an iPhone` and `Closing the share options is not an error` are FB-1's.)
## Contract (copied from design.md, D3 and D5)
Imports from FB-1 (merged before this wave): `photoFileName`, `downloadErrorText`, `savePhotoFile` from `./savePhoto`; `api.downloadPhoto(kind, path): Promise<Blob>`.
In `PhotoDialog` (`apps/web/src/shared/PhotoParts.tsx`), only that function changes:
- `const canDownload = photo.kind === 'album' || photo.kind === 'session';` (explicit; the cover and challenge kinds get nothing).
- State `saving` (boolean) plus a `useRef(false)` guard, and `downloadError` (string), separate from `remove.error`.
- `download`: if the ref is set return; set ref and `saving`, clear `downloadError`; `const blob = await api.downloadPhoto(photo.kind, photo.path); await savePhotoFile(blob, photoFileName(photo));` in `try`; `catch (e) { setDownloadError(downloadErrorText(e)); }`; `finally` clear both. `'cancelled'` sets no error. The dialog is never closed by a download.
- In the body, only when `canDownload && !confirm`, after the caption (`{photo.caption && <p>…`) and before `{confirm && …}`:
  1. `<p className="small">Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.</p>` (exact text, once)
  2. `{downloadError && <p className="err" role="alert">{downloadError}</p>}`
  3. `<ActionButton className="btn" width="100%" minHeight="48px" whiteSpace="normal" disabled={saving} onClick={download}>{saving ? 'Đang tải…' : 'Tải về'}</ActionButton>` (no `tone`, no `danger` class)
- The existing `remove.error` line and the footer (`Đóng` | `Xóa ảnh` / `Hủy` | `Xác nhận xóa`) stay as they are. `ConfirmDialog.tsx` is not edited.
`apps/ios/ios/App/App/Info.plist`: directly after the `NSPhotoLibraryUsageDescription` `<string>` line add (same tab indentation):
```
	<key>NSPhotoLibraryAddUsageDescription</key>
	<string>Lưu ảnh của nhóm vào thư viện Ảnh.</string>
```
## Files
Create: `apps/web/src/features/community/photo-download.test.tsx` · Edit: `apps/web/src/shared/PhotoParts.tsx`, `apps/ios/ios/App/App/Info.plist` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/photos.test.tsx` (imports, `vi.hoisted` api mock, `open('Album')`, `renderWithQuery(<GroupScreen />)`, `fakeApi`, `leo`, `phi`, `dong`; the block `describe('Group cover photo view', …)` for the cover). Album photo: `vi.mocked(h.api.album).mockResolvedValue([{ id: 'p1', kind: 'album', path: 'g/leo/a.jpg', caption: 'Sáng nay', ownerName: 'Vy', ownerId: 'vy', createdAt: '2026-11-26T01:00:00Z', sessionId: null }])` (`ownerId: 'vy'` is needed: without it the owner is read from the path, which would make Leo the owner), then click the button named `Xem ảnh của Vy`. The Bảng tin session photo is opened with the button named `Xem ảnh lớn` (`GroupScreen.tsx`, `Feed`; read how `photos.test.tsx` or `group.test.tsx` renders a feed event with a photo and copy it). Header line: `// spec: community (Download a group photo, Download stays apart from delete, A failed download keeps the enlarged view usable, No download for challenge photos or the group cover) — change photo-download`.
## Test setup
`vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))` as in `photos.test.tsx`; `h.api = fakeApi()` in `beforeEach`. jsdom lacks `URL.createObjectURL`: set `URL.createObjectURL = vi.fn(() => 'blob:x')` and `URL.revokeObjectURL = vi.fn()`, and spy `HTMLAnchorElement.prototype.click` (`vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked.push(this.download) })`). jsdom has no `matchMedia` or `navigator.share`, so the link path runs: a download shows as one anchor click whose `download` matches `/^calis-lvt-[a-z0-9]+\.jpg$/`. Restore in `afterEach`.
- `Member downloads another member's album photo`: the signed-in user is Leo and the photo is Vy's; click `Tải về`; one anchor click, `h.api.downloadPhoto` called with `('album', 'g/leo/a.jpg')`; the dialog named `Ảnh phóng to` is still open; no button named `Xóa ảnh`.
- `Download after the photo link expired`: `h.api.photoUrl` is never asked on tap: assert `downloadPhoto` was called on tap, with `expect(h.api.downloadPhoto).toHaveBeenCalledTimes(1)` after one tap, and that `photoUrl` call count did not rise between before and after the tap.
- `Download without network shows a message`: `vi.mocked(h.api.downloadPhoto).mockRejectedValue(new TypeError('Failed to fetch'))`; after the tap an alert with `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.`, no anchor click, `Tải về` enabled and `Đóng` closes the dialog.
- `Download of a photo deleted meanwhile`: reject with `new Error('photo not found')`; alert `Ảnh này đã bị xóa.`; `Đóng` closes the dialog.
- `Download cannot be started twice at once`: make `downloadPhoto` return a promise you resolve later; tap twice with `userEvent`; the button's name is `Đang tải…` and it is disabled; after resolving, `downloadPhoto` was called once and one anchor click happened.
- `Owner sees download and delete as separate buttons`: Leo's own photo; `Tải về` and `Xóa ảnh` are two different buttons, `Tải về` does not have the class `danger`.
- `Downloading never deletes`: tap `Tải về` on Leo's own photo; no text `Ảnh sẽ bị gỡ khỏi nhóm.`, `h.api.deleteGroupPhoto` not called.
- `Challenge photos offer no download`: copy the challenge setup of `Check in from the challenge card` with `myBeforePhoto: 'g/leo/b.jpg'` and `joined: true`; assert `screen.queryByRole('button', { name: 'Tải về' })` is null.
- `Group cover view has no download`: `groupCover` resolves a `kind: 'cover'` photo; click `Xem ảnh bìa nhóm`; the dialog opens and has no button `Tải về` and no text `Ảnh tải về là bản đã thu nhỏ`.
## Steps
1. Write the tests named as the scenarios; run them and see the new ones fail (the two "already holds" may be green). Commit: `test(FB-2): download button scenarios`
2. Implement until green; run the type check. Commit: `feat(FB-2): Tải về in the enlarged photo view`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/photo-download.test.tsx src/features/community/photos.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Reach (for the Acceptance lines)
Trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`), signed in as the seeded Leo: Nhóm tab → Album tab → button `Xem ảnh của <name>` (needs a photo: Album tab → `+ Thêm ảnh` → pick a jpg → `Đăng ảnh`). Bảng tin: Nhóm tab → Bảng tin tab → button `Xem ảnh lớn` on a post with a photo. Cover: Nhóm tab → image button `Xem ảnh bìa nhóm` (a leader adds one with `Thêm ảnh`).
## Acceptance (QE checks each line)
- [ ] All scenario tests above exist with exact names and pass; red commit before feat commit; `photos.test.tsx` still passes.
- [ ] `git diff --stat` lists only the three files in Files.
- [ ] In the album photo dialog, the note `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.` appears once, in an element with computed `font-size` equal to the `--fs-small` value (read `getComputedStyle(document.documentElement).getPropertyValue('--fs-small')`) and `color` equal to the dialog body's `--muted` colour, at 320, 360 and 768 px, light and dark.
- [ ] `Tải về` button: computed `height` at least 48px, `width` equal to the dialog content width, text colour is not the danger colour (`getComputedStyle(document.documentElement).getPropertyValue('--danger')`), at 320, 360 and 768 px, light and dark.
- [ ] At 320 px for the owner: `Tải về` is on its own row above a row holding `Đóng` and `Xóa ảnh`; no horizontal scroll (`document.documentElement.scrollWidth <= 320`); screenshot opened.
- [ ] After tapping `Xóa ảnh` (confirm state) neither the note nor `Tải về` is shown; the dialog shows `Ảnh sẽ bị gỡ khỏi nhóm.` with `Hủy` and `Xác nhận xóa`.
- [ ] The cover dialog has no note and no `Tải về`; `Gỡ ảnh bìa` still shows for a leader.
- [ ] In trial mode on a computer (Chromium) tapping `Tải về` downloads a file named `calis-lvt-<8 characters>.jpg` (Playwright `page.waitForEvent('download')`), and the dialog stays open.
- [ ] `Info.plist` has `NSPhotoLibraryAddUsageDescription` with `Lưu ảnh của nhóm vào thư viện Ảnh.` (`plutil -lint apps/ios/ios/App/App/Info.plist` prints OK).
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- `docs/ui-spec.md`: touch targets at least 44px (here 48px), `err` lines use role alert, danger colour only for destructive actions. Business rules stay in the database. Test names equal scenario names.
