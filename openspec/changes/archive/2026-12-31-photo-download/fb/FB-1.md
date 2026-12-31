# FB-1 · Fetch the stored file and save it (API and helper)
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Add `api.downloadPhoto` (Supabase, trial mode, fake) and `shared/savePhoto.ts` (file name, share-or-link save, error text), with no screen change.
## Scenarios (test names, exact)
- Closing the share options is not an error (specs/community/spec.md) · new
- Download on an iPhone (specs/community/spec.md) · new
Both are tested on `savePhotoFile` (the helper): the dialog scenarios are FB-2's.
## Contract (copied from design.md)
In `apps/web/src/shared/api/types.ts`, next to `photoUrl`:
```ts
/** The stored JPEG itself, fetched now (never from the cached signed link). Rejects with Error('photo not found') when the file is gone or not readable; any other rejection means the network or the server failed. */
downloadPhoto(kind: PhotoKind, path: string): Promise<Blob>;
```
Supabase (`supabaseApi.ts`), after `photoUrl`:
```ts
async downloadPhoto(kind, path) {
  const r = await db().storage.from(bucketFor(kind)).download(path, { cacheNonce: String(Date.now()) });
  if (r.error) {
    const e = r.error as { status?: number; statusCode?: string; message: string };
    if (e.status === 404 || e.statusCode === '404') throw new Error('photo not found');
    throw new Error(e.message);
  }
  return r.data;
},
```
Trial mode (`local/localApi.ts`), after `photoUrl`:
```ts
async downloadPhoto(_kind, path) {
  const url = files.get(path);
  if (!url) throw new Error('photo not found');
  return (await fetch(url)).blob();
},
```
Fake (`test/fakeApi.ts`), next to `photoUrl`: `downloadPhoto: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })),`
New `apps/web/src/shared/savePhoto.ts` (no React, no comments beyond one short doc line per export, as in `photos.ts`):
```ts
export type SaveResult = 'shared' | 'downloaded' | 'cancelled';
export function photoFileName(photo: { id: string }): string;
export function downloadErrorText(e: unknown): string;
export async function savePhotoFile(blob: Blob, fileName: string): Promise<SaveResult>;
```
- `photoFileName`: `calis-lvt-` + first 8 characters of `photo.id` with every character outside `[a-zA-Z0-9]` removed, lower-cased (`anh` if nothing is left) + `.jpg`. Example: `{ id: '1A2B3C4D-0000-4000-8000-000000000000' }` → `calis-lvt-1a2b3c4d.jpg`.
- `downloadErrorText`: `Ảnh này đã bị xóa.` when `e instanceof Error && e.message === 'photo not found'`, else `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.`
- `savePhotoFile`: build `const file = new File([blob], fileName, { type: 'image/jpeg' })`. Share path only when ALL hold: `typeof navigator.canShare === 'function'`, `typeof navigator.share === 'function'`, `navigator.canShare({ files: [file] })` is true, and `typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches`. Then `await navigator.share({ files: [file] })` → return `'shared'`; if it throws a `DOMException` whose `name === 'AbortError'` → return `'cancelled'`; any other throw falls through to the link path. Link path: `URL.createObjectURL(blob)`, an `<a>` with `href` and `download = fileName`, appended to `document.body`, `.click()`, removed, `setTimeout(() => URL.revokeObjectURL(url), 60_000)`, return `'downloaded'`.
## Files
Create: `apps/web/src/shared/savePhoto.ts`, `apps/web/src/shared/savePhoto.test.ts`, `apps/web/src/shared/api/downloadPhoto.test.ts` · Edit: `apps/web/src/shared/api/types.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/shared/api/local/localApi.ts`, `apps/web/src/test/fakeApi.ts` · Touch nothing else.
## Pattern to follow
`apps/web/src/shared/photos.ts` (a small browser-only helper beside `api`) and `photoUrl` in `supabaseApi.ts` / `localApi.ts` for the API shape. First line of the test file: `// spec: community (Download a group photo, A failed download keeps the enlarged view usable) — change photo-download`.
## Test setup
Plain Vitest in jsdom (`src/test/setup.ts`), no React. jsdom has no `navigator.share`, `navigator.canShare`, `window.matchMedia` or `URL.createObjectURL`: stub them per test with `Object.defineProperty(navigator, 'share', { value: vi.fn(), configurable: true })`, `window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList)`, `URL.createObjectURL = vi.fn(() => 'blob:x')`, `URL.revokeObjectURL = vi.fn()`, and delete the stubs in `afterEach` (`vi.restoreAllMocks()`, `delete (navigator as any).share`). Spy `HTMLAnchorElement.prototype.click` to read the anchor's `download` and `href`.
Tests (names exact for the two scenarios):
- `Download on an iPhone`: matchMedia coarse = true, canShare returns true, share resolves → `savePhotoFile` returns `'shared'`, `navigator.share` was called once with `{ files: [File named 'calis-lvt-1a2b3c4d.jpg' of type 'image/jpeg'] }`, no anchor click.
- `Closing the share options is not an error`: share rejects with `new DOMException('x', 'AbortError')` → resolves `'cancelled'`, no throw, no anchor click.
- extra (any names): a computer (matchMedia coarse = false, canShare true) clicks an anchor with `download === 'calis-lvt-1a2b3c4d.jpg'` and returns `'downloaded'`, share not called; `NotAllowedError` falls back to the anchor; `photoFileName` with ids `'p1'`, a UUID in capitals and `'---'`; `downloadErrorText` for `new Error('photo not found')` and `new TypeError('Failed to fetch')`.
`apps/web/src/shared/api/downloadPhoto.test.ts` (stub `fetch` exactly as `feedQuery.test.ts` does, any test names; each case answers with a `Response`):
- HTTP 400 with body `{"statusCode":"404","error":"not_found","message":"Object not found"}`, and HTTP 404 with the same body → rejects with `photo not found`.
- HTTP 400 with body `{"statusCode":"403","error":"Unauthorized","message":"jwt expired"}` → rejects, and the message is not `photo not found`.
- `fetch` rejects with `new TypeError('Failed to fetch')` → rejects, and the message is not `photo not found`.
- HTTP 200 with a JPEG body → resolves a Blob; the requested URL has the photo path and a `cacheNonce` query parameter, and is not a signed link.
## Steps
1. Write the tests; run them and see them fail. Commit: `test(FB-1): save a photo through share or link`
2. Implement until green; run the type check. Commit: `feat(FB-1): downloadPhoto and savePhotoFile`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/shared/savePhoto.test.ts src/shared/api/downloadPhoto.test.ts` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The two scenario tests exist with the exact names and pass; the red commit comes before the feat commit.
- [ ] `git diff --stat` lists only the seven files in Files.
- [ ] The type check passes: every `Api` implementation (supabase, local, fake) has `downloadPhoto`.
- [ ] `supabaseApi.ts` `downloadPhoto` uses `storage.from(bucketFor(kind)).download(path, { cacheNonce: … })` and never `createSignedUrl`/`photoUrl`.
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- Business rules stay in the database; this is transport only. Test names equal scenario names. No comments in code beyond the one-line doc comments the contract shows.
