## Context

Small change, no SA run: the TL wrote this design from the code. The BR (`proposal.md`, `specs/community/spec.md`, 13 scenarios) is approved with Q1 = (a) show the resized note, Q2 = (a) no button on the group cover, Q3 = (a) the iOS app gets the button in its next build. No database, migration, RLS or storage-policy change: storage already lets every group member read `group-media`.

Facts read from the code (2026-12-31):
- `PhotoDialog` in `apps/web/src/shared/PhotoParts.tsx` is a `ConfirmDialog` (Chakra dialog, width `min(100% - 32px, 380px)`, footer = 2-column grid: `Đóng` and `Xóa ảnh`). It is used by the Album tab (`GroupScreen.tsx` `Xem ảnh của <name>`), Bảng tin (`Xem ảnh lớn`) and the group cover (`Xem ảnh bìa nhóm`, `photo.kind === 'cover'`). Challenge before/after photos open no dialog.
- `api.photoUrl(kind, path)` returns a one-hour signed link, cached by react-query for 50 minutes (`PhotoImg`). It must not be used to download.
- `@supabase/storage-js` 2.119.2 (`node_modules/@supabase/storage-js/dist/index.cjs`): `storage.from(bucket).download(path, { cacheNonce })` returns `{ data: Blob, error }` and does not throw. A non-2xx answer becomes a `StorageApiError` with numeric `status` and `statusCode` (string) read from the JSON body; a failed `fetch` (no network) becomes a `StorageUnknownError` with no `status`. Storage answers a missing object as `{statusCode: "404", error: "Object not found"}` and, with row-level security, the same "not found" for an object the caller may not read, and may carry HTTP 400 or 404. So "photo deleted" cannot be told from "not allowed" by the client, and does not need to be: both mean this photo cannot be had.

## Decisions

### D1. Fetching the file afresh: `api.downloadPhoto`
New method on `Api` (`shared/api/types.ts`), next to `photoUrl`:

```ts
/** The stored JPEG itself, fetched now (never from the cached signed link). Rejects with Error('photo not found') when the file is gone or not readable; any other rejection means the network or the server failed. */
downloadPhoto(kind: PhotoKind, path: string): Promise<Blob>;
```

- Supabase (`supabaseApi.ts`): `const r = await db().storage.from(bucketFor(kind)).download(path, { cacheNonce: String(Date.now()) });`. `cacheNonce` makes the URL unique so the browser's HTTP cache cannot answer for a photo deleted since it was seen. On `r.error`: if `status === 404 || statusCode === '404'` (read as `(r.error as { status?: number; statusCode?: string })`) throw `new Error('photo not found')`; otherwise throw `new Error(r.error.message)`. HTTP 400 alone is not "not found": storage also answers 400 for an expired session, with another `statusCode` in the body, and that must not say the photo was deleted. A `StorageUnknownError` has none of these, so it falls into "otherwise".
- Trial mode (`local/localApi.ts`): the `files` map holds an object URL per path, as `photoUrl` reads it. `downloadPhoto`: `const url = files.get(path); if (!url) throw new Error('photo not found'); return (await fetch(url)).blob();` (the same message `photoUrl` already throws).
- Fake (`test/fakeApi.ts`): `downloadPhoto: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' }))`. A test makes it reject with `new Error('photo not found')` for a deleted photo, or with `new TypeError('Failed to fetch')` for no network.
- The caller tells the two apart by one rule, in `shared/savePhoto.ts`: `downloadErrorText(e)` returns `Ảnh này đã bị xóa.` when `e instanceof Error && e.message === 'photo not found'`, else `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.`

### D2. File name
`photoFileName(photo: { id: string }): string` = `calis-lvt-` + the first 8 characters of `photo.id` after removing everything that is not `[a-zA-Z0-9]`, lower-cased, + `.jpg`; if nothing is left the middle part is `anh`. Ids are UUIDs in production, so `calis-lvt-1a2b3c4d.jpg`. ASCII only, no spaces, no caption or member name (no Vietnamese diacritics or `/` in a file system name).

### D3. Saving: share sheet on a phone, a file on a computer
New file `apps/web/src/shared/savePhoto.ts` (no React), exports `photoFileName`, `downloadErrorText` and:

```ts
export type SaveResult = 'shared' | 'downloaded' | 'cancelled';
export async function savePhotoFile(blob: Blob, fileName: string): Promise<SaveResult>;
```

Order inside `savePhotoFile`:
1. `const file = new File([blob], fileName, { type: 'image/jpeg' })`.
2. Use the share sheet only when all three hold: `typeof navigator.canShare === 'function'`, `typeof navigator.share === 'function'`, `navigator.canShare({ files: [file] })` is true, and the main pointer is touch: `typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches`. The pointer test is what keeps a computer on a downloaded file even where its browser (Chrome, Edge, Safari on a Mac) can share files. jsdom has no `matchMedia`, so tests are on the link path unless they stub it.
3. Share path: `await navigator.share({ files: [file] })` → return `'shared'`. If it throws a `DOMException` named `AbortError` (the user closed the sheet) → return `'cancelled'`, no error. Any other throw (`NotAllowedError` because the tap's user activation had expired during a slow fetch, `TypeError`, `DataError`) falls through to step 4: a saved file is better than an error.
4. Link path: `const url = URL.createObjectURL(blob)`, an `<a>` with `href = url` and `download = fileName`, appended to `document.body`, `click()`, removed, and `URL.revokeObjectURL(url)` after `setTimeout(…, 60_000)`. Return `'downloaded'`.

Slow fetch and iOS Safari: the tap starts the fetch, and `share()` runs right after it resolves. A photo is at most about 400 KB (1600 px, JPEG 0.8), so on a normal connection `share()` runs well inside the activation window. On a very slow connection the activation may expire; step 3 then ends in step 4, so the member still gets the file (on iOS Safari a downloaded file goes to Downloads and can be saved to Ảnh from its preview). All approved scenarios hold with this design. Nothing is prefetched on open: scenario "Download after the photo link expired" and "Download of a photo deleted meanwhile" need a fetch at the tap. The cost is the slow-network fallback above, accepted; manual check M1 looks at it.

### D4. iOS app (Capacitor shell, WKWebView)
No new plugin and no new dependency. WKWebView in iOS 16.4 (the shell's minimum) exposes the Web Share API with files in the same way Safari does, so `share()` is expected to open the system sheet with `Lưu hình ảnh`; this is an expectation, not verified on a device (M2). If WKWebView lacks `navigator.canShare`, the link path runs, and a blob link download does nothing in WKWebView: the iOS app would then need `@capacitor/share` and `@capacitor/filesystem`, a new dependency and a new BR. That is only for the stakeholder to decide if M2 fails. `apps/ios/ios/App/App/Info.plist` gets, after `NSPhotoLibraryUsageDescription`: `<key>NSPhotoLibraryAddUsageDescription</key><string>Lưu ảnh của nhóm vào thư viện Ảnh.</string>` (needed if iOS asks to add to Photos). No iOS build is part of this change; the next build carries it.

### D5. The dialog: states and layout
Change only `PhotoDialog` in `PhotoParts.tsx`. `ConfirmDialog` is not edited (its footer stays `Đóng` | `Xóa ảnh`, or `Hủy` | `Xác nhận xóa`).
- `const canDownload = photo.kind === 'album' || photo.kind === 'session'`. The cover (`'cover'`) and the challenge kinds get no button and no note, by this explicit test (never by "not the owner").
- When `canDownload && !confirm`, the dialog body shows, after the caption: the note `<p className="small">Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.</p>` (small muted text: the body is already `var(--muted)`, `small` sets `--fs-small`), then the download error `<p className="err" role="alert">` if any, then the button `<ActionButton className="btn" width="100%" minHeight="48px" whiteSpace="normal" disabled={saving} onClick={download}>{saving ? 'Đang tải…' : 'Tải về'}</ActionButton>` (not `tone="danger"`, no `danger` class). Below it, the footer shows `Đóng` | `Xóa ảnh` (owner) or `Đóng` full width (everyone else). So at 320 px the three controls are in two rows, each at least 48 px high and inside the 256 px content width: `Tải về` full width above, `Đóng` and `Xóa ảnh` side by side below. `Tải về` and `Xóa ảnh` are never in one row.
- In the delete-confirm state (`confirm` true) the note and `Tải về` are hidden, so the confirm view is as before (`Ảnh sẽ bị gỡ khỏi nhóm.`, `Hủy` | `Xác nhận xóa`).
- `download` runs: if `saving` (a `useRef` flag as well as state) return; set saving, clear the download error; `const blob = await api.downloadPhoto(photo.kind, photo.path)`; `await savePhotoFile(blob, photoFileName(photo))`; catch → set `downloadErrorText(e)`; finally clear saving. `'cancelled'` sets no error. The dialog is never closed by a download.
- The download error is a separate state from `remove.error`; both render as `err` with role alert.

## Invariants

None: no save, sync or retry of stored state, and no second writer. The only repeated action is the double tap, which is a scenario ("Download cannot be started twice at once").

## Manual checks (no automated test can do these)

- M1. A real iPhone, Safari and the installed web app: tap `Tải về`, the system sheet opens, `Lưu hình ảnh` puts the photo in Ảnh; also with Wi-Fi off after opening (error line), and by closing the sheet (no error). Done by the stakeholder or Team Lead on a device; the QE cannot.
- M2. The iOS app on a device after the next build: same as M1; if the sheet does not open, report to the stakeholder (D4).
- M3. A real Android phone, Chrome: the share sheet opens, or a `.jpg` lands in Downloads.
- M4. A computer, Chrome and Safari: a `calis-lvt-<8 characters>.jpg` file is downloaded, no share sheet.

## Prototype

`prototype/index.html` photo view (`lbHtml`, line about 2010): a `Tải về` button (`class="btn sm" data-act="dlph" data-id=…`) for album photos only (not the cover), before `Đóng`, saving through an `<a download>` on the photo's own `url`; the note line under the caption. The prototype has no real network, so no error paths. The visual parity run that counts is the one at integration; the prototype photo view is not in the screenshot set, so its parity is by reading the demo, not by a pixel number.
