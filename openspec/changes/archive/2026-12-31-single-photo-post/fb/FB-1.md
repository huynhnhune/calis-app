# FB-1 · One tap on Đăng ảnh posts one photo
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Make a double tap on `Đăng ảnh` post one photo, from the Album tab and from Bảng tin, and keep retry after an error working.
## Scenarios (test names, exact)
- Double tap on Đăng ảnh in the Album posts one photo (specs/community/spec.md) · new
- Double tap on Đăng ảnh from Bảng tin posts one photo · new
- A failed post can be tapped again · already holds (the old code passes it; it guards the fix against a guard that never releases)
## Escaped
Should have been caught by: a test that double-clicks the form's button (none existed; `photos.test.tsx` taps once) · Check added here: `apps/web/src/features/community/single-photo-post.test.tsx`, the two double-tap tests, which fail on the code before the fix.
## Contract (copied from design.md, D1)
In `PhotoPost` (`apps/web/src/features/community/GroupScreen.tsx`, the function starting `function PhotoPost({ label }`):
- Import `useRef` from `react` (extend the existing `react` import).
- Add `const posting = useRef<File | null>(null);` next to the other `useState` lines.
- In the existing `post` mutation's `onError`, add `posting.current = null;` before the existing `setError(...)`. Do not add anything to `onSuccess`.
- Replace the button's `onClick={() => post.mutate(file)}` by a handler: `if (posting.current === file) return; posting.current = file; post.mutate(file);`.
- Keep `disabled={post.isPending}` and the label `Đang tải lên…`.
Change nothing else in the file.
## Files
Create: `apps/web/src/features/community/single-photo-post.test.tsx` · Edit: `apps/web/src/features/community/GroupScreen.tsx` · Touch nothing else.
## Pattern to follow
`apps/web/src/features/community/photos.test.tsx`: its imports, `vi.hoisted` api mock, `beforeEach(() => { h.api = fakeApi(); })`, `open('Album')` and `user.upload(await screen.findByLabelText('+ Thêm ảnh'), photo())`. Header line: `// spec: community (One tap posts one photo) — change single-photo-post`.
## Test setup
`vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))`, `fakeApi()` from `../../test/fakeApi`, `renderWithQuery(<GroupScreen />)`, `act` from `@testing-library/react`.
- Album: open the `Album` tab, upload a file with the label `+ Thêm ảnh`.
- Bảng tin: the default tab; upload with the label `+ Đăng ảnh` (the picker's label; the form's button is named `Đăng ảnh`).
- Make `uploadPhoto` slow: `let finish!: (id: string) => void; vi.mocked(h.api.uploadPhoto).mockImplementation(() => new Promise<string>((r) => { finish = r; }));`.
- Fire the two clicks in ONE synchronous step, never `user.dblClick` and never two awaited `user.click`: `const b = screen.getByRole('button', { name: 'Đăng ảnh' }); act(() => { b.click(); b.click(); });` then `expect(h.api.uploadPhoto).toHaveBeenCalledTimes(1)`; then `finish('photo-1')` inside `await act(async () => {})` and expect still 1 call.
- Failed post: first `uploadPhoto` call rejects (`mockRejectedValueOnce(new Error('network'))`), the second resolves; click once with `user.click`, wait for the alert, click `Đăng ảnh` again with `user.click`, expect 2 calls in total and no error shown after.
## Steps
1. Write the three tests named as the scenarios; run them and SHOW THE RED RUN: the two double-tap tests must fail with `uploadPhoto` called 2 times (if they pass on the unfixed code, the clicks are not synchronous enough: fix the test, not the code). Commit: `test(FB-1): double tap posts one photo`
2. Implement the guard until green; run the type check. Commit: `feat(FB-1): one tap posts one photo`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/community/single-photo-post.test.tsx src/features/community/photos.test.tsx src/features/community/group.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Reach (for the Acceptance lines)
Trial mode (`npm run dev:local -w @calis/web -- --port <port> --strictPort`) as Leo: Nhóm tab → Album tab → `+ Thêm ảnh` → pick a jpg → `Đăng ảnh` (double-click it). Bảng tin: Nhóm tab → Bảng tin tab → `+ Đăng ảnh` → pick a jpg → `Đăng ảnh`.
## Acceptance (QE checks each line)
- [ ] The three tests exist with the exact scenario names and pass; the red commit comes first and its run showed the two double-tap tests failing.
- [ ] `git diff --stat` lists only the two files in Files.
- [ ] In trial mode, double-clicking `Đăng ảnh` in the Album tab (Playwright `dblclick`) leaves exactly one new photo in the Album; the same on Bảng tin; a single click still posts one.
- [ ] After a post the next picked photo posts (the guard does not block a second, different photo).
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "A check, not a reminder": the added test fails before the fix. Test names equal scenario names.
