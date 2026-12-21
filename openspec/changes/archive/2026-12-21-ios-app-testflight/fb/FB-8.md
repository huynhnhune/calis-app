# FB-8 · Unsaved workout across a WebView reload
Dev: dev-1 · QE: qe-2 · Wave: 3 · Lane: [ui] · Tasks: 8.1, 8.2, 8.3, 8.4 · Depends on: FB-1 (and FB-6 merged, because the sign-out scenarios run through `useSignOut`)

## Goal
On the iOS app, keep the unsaved workout in `sessionStorage` so it survives a WebView reload but not a cold launch, without changing the web.

## Scenarios (test names, exact)
In `apps/web/src/features/assignments/assign.test.tsx` (four new tests; each sets `iosBridge.isIosApp = true`):
- `Switching tabs on iOS keeps the unsaved workout` (specs/ios-app/spec.md) · already holds (the old code passes it, so its test may be green before the feat)
- `Leaving the iOS app for a moment keeps the unsaved workout` · new
- `Sign-out on iOS with an unsaved workout asks first` · already holds
- `Keeping the workout at sign-out keeps notifications` (specs/notifications/spec.md) · already holds
In `apps/web/src/shared/keptWork.test.ts` (new), support tests (no scenario name): on iOS `keepWork` writes `calis.keptWork` to `sessionStorage`; a new `QueryClient` gets the entry back through `keptWork(qc)`; `forgetWork` clears it; with `isIosApp = false` nothing is written; a corrupt JSON entry is removed and treated as empty.

## Contract (copied from design.md)
**`keptWork.ts`**: add `import { isIosApp } from './ios/iosBridge';` and `const STORE = 'calis.keptWork';`.
- `keepWork` also does `if (isIosApp) sessionStorage.setItem(STORE, JSON.stringify(entry))`.
- `forgetWork` also does `if (isIosApp) sessionStorage.removeItem(STORE)`.
- New private `restore(qc)`, called at the start of `keptWork` and `unsavedWorkout` when `isIosApp && !kept.has(qc)`: parse `sessionStorage.getItem(STORE)` into `kept`; on a parse error, remove the key.

**`AssignScreen.tsx`**: in `AssignPanel`'s `const [left] = useState(() => {`, right after `if (before?.userId !== userId) return undefined;`, add `if (before.draft) rowKey = Math.max(rowKey, ...before.draft.rows.map((r) => r.key + 1));`.

Behaviour: the web keeps today's behaviour (`isIosApp` is false; "Reloading drops the workout" stays green). Swipe-close and relaunch drops it (the WebView's session storage starts empty on a cold launch). Sign-out with an unsaved workout asks first through the existing `Bỏ thay đổi?` dialog; keeping the workout (`Tiếp tục sửa`) never calls `signOut`, `unsubscribePush` or `iosForgetPushToken`.

Already available (merged): `apps/web/src/shared/ios/iosBridge.ts` (`isIosApp`), `apps/web/src/test/iosBridgeMock.ts`.

## Files
Create: `apps/web/src/shared/keptWork.test.ts` · Edit: `apps/web/src/shared/keptWork.ts`, `apps/web/src/features/assignments/AssignScreen.tsx`, `apps/web/src/features/assignments/assign.test.tsx` · Touch nothing else.
Insertion points are by content: the `useState` initialiser of `AssignPanel` named above; in `assign.test.tsx` put the four tests in a new `describe('iOS app', …)` at the end of the file's top-level describe, after the last existing test.

## Pattern to follow
- `keptWork.ts` itself (the `WeakMap` per `QueryClient`), and the existing `assign.test.tsx` tests `Sign-out with an unsaved workout asks first` and the tab-switch test (copy their setup for the iOS versions).

## Test setup
- `keptWork.test.ts`, header `// spec: ios-app (Unsaved workout on the iOS app) — change ios-app-testflight`: mock `./ios/iosBridge` with `iosBridgeMock` (`vi.mock('./ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge)`); `sessionStorage.clear()` in `beforeEach`; set `iosBridge.isIosApp` per test.
- `assign.test.tsx`: add the `iosBridge` mock (`vi.mock('../../shared/ios/iosBridge', async () => (await import('../../test/iosBridgeMock')).iosBridge)`) with `resetIosBridge(false)` in `beforeEach` and `sessionStorage.clear()` in `afterEach`. Add a header line naming the requirement and tests.
  - `Switching tabs on iOS keeps the unsaved workout`: as `Another screen`: `Bài mới` with a note, `Sang Lịch`, `Về Giao bài` → the editor shows the note.
  - `Leaving the iOS app for a moment keeps the unsaved workout`: `Sửa bài` with a typed note; unmount; new `QueryClient`; render `<AssignScreen />` with it → the editor shows the note; `+ Thêm bài` adds a row without a duplicate React key (spy `console.error`: not called). Render with an explicit client: `render(<ChakraProvider value={system}><QueryClientProvider client={qc}><AssignScreen /></QueryClientProvider></ChakraProvider>)`; the imports already exist in the file.
  - `Sign-out on iOS with an unsaved workout asks first`: as `Sign-out with an unsaved workout asks first`: dialog `Bỏ thay đổi?`; `signOut` and `unsubscribePush` not called.
  - `Keeping the workout at sign-out keeps notifications`: `iosPushToken` → `'ab…'`; dirty `Sửa bài`, `Đăng xuất`, `Tiếp tục sửa` → `unsubscribePush`, `iosForgetPushToken` and `signOut` not called.

## Steps
1. Write the tests named as the scenarios; run them and see them fail or, for "already holds", pass. Commit: `test(FB-8): iOS unsaved workout tests`
2. Implement until green; run the type check. Commit: `feat(FB-8): keep the unsaved workout across a WebView reload on iOS`

## Commands
Test: `npm test -w @calis/web -- src/shared/keptWork.test.ts src/features/assignments/assign.test.tsx` · Type check: `npm run typecheck`

## Reach
iOS-only behaviour cannot be reached in a browser. The web path, to confirm unchanged: `npm start` → switch to the leader (trial member picker, `Phi Le`) → tab `Giao bài` → `Bài mới`, type a note → tab `Lịch` → back to `Giao bài`: the note is still there; reload the page: the note is gone.

## Acceptance (QE checks each line)
- [ ] The command above is green; the four scenario names appear exactly as test names; headers present; the existing `Reloading drops the workout` and the other old tests pass unchanged (`git diff … | grep '^-'` for the test files lists no removed assertion).
- [ ] `keptWork.ts`: every `sessionStorage` call sits behind `isIosApp` (read the code; with `isIosApp` false nothing is written, proved by the support test).
- [ ] `AssignScreen.tsx` diff is exactly one added line in the `useState` initialiser, after the `if (before?.userId !== userId) return undefined;` line.
- [ ] Web in a browser (trial mode, see Reach): note kept across a tab switch; reload drops it.
- [ ] `git diff --stat` lists only the four files under Files.

## Rules that apply
- A8 (design.md Decision 6): closing the app drops the workout; a moment away keeps it.
- Manual check M4 (kill the WebContent process in the simulator) is not yours; if it shows session storage does not survive, the Decision 6 fallback changes only `keptWork.ts` (a new FB).
