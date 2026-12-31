# FB-1 · The `useOnceMutation` hook and its tests
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Create the shared hook that replaces `useMutation` at every write site, with the property test of its three invariants.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Quick second tap sends nothing more · new
- Tapping again after a success sends again · new
- Tapping again after a failure sends again · new
- A different choice is still sent · new
- The same choice twice is sent once · new
## Invariants
- I1: While a call with key k is in flight, or its settled state has not been committed, another call with k never starts a second `mutationFn`. · events: call, settle, commit
- I2: Once every started call with key k has settled (success or error) and React has committed, the next call with k starts. · events: call, settle(ok or error), commit
- I3: A call with key k is never dropped because of a call with a different key. · events: call(a), call(b), settle
## Contract (copied from design.md, D1 to D3)
Create `apps/web/src/shared/useOnceMutation.ts` exporting `useOnceMutation` and `byVariables` exactly as the sketch in design.md D1 (read it first). Rules the code must keep: the lock is a synchronous `useRef<Set<string>>` taken before calling the underlying `mutate`; the release is `onSettled` → `setTimeout` → `setTimeout` → add to a `settled` set and `setState` → a `useEffect` (no dependency list) removes settled keys from `held`; `mutate` returns without doing anything when the key is held, and does not call the caller's `mutate`-level callbacks then; the result has no `mutateAsync`; the caller's own `onSettled` is awaited first and a throw in it must still release (`try`/`finally`); `key` is read from a ref so a new closure each render works. Types: `UseMutationOptions & { key?: (variables: TVariables) => string }`; fix generic typing until `npm run typecheck` passes; no `any` unless unavoidable, no comments except one short doc line per export (as `apps/web/src/shared/photos.ts`).
## Files
Create: `apps/web/src/shared/useOnceMutation.ts`, `apps/web/src/shared/useOnceMutation.test.tsx` · Edit: none · Touch nothing else.
## Pattern to follow
Hook tests in `apps/web/src/shared/signOut.test.tsx` for the `QueryClientProvider` wrapper; `apps/web/src/features/community/single-photo-post.test.tsx` for the synchronous `act` double call. Header line: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Test setup
`renderHook` from `@testing-library/react` with a wrapper that provides a fresh `QueryClient` (`defaultOptions: { mutations: { retry: false } }`); `mutationFn: vi.fn(() => new Promise((resolve, reject) => { pending.push({ resolve, reject }); }))` so the test settles it by hand. Fire two calls in one step: `act(() => { result.current.mutate('x'); result.current.mutate('x'); })`. Use `vi.useFakeTimers()` and make the commit step `await act(async () => { await vi.runAllTimersAsync(); })`.
- `Quick second tap sends nothing more`: two calls with no key in one `act`; `mutationFn` called once.
- `Tapping again after a success sends again`: one call, resolve it, commit, call again; called twice.
- `Tapping again after a failure sends again`: same with `reject(new Error('x'))`; called twice; also assert the hook did not throw.
- `A different choice is still sent`: with `key: byVariables`, `mutate('a')` and `mutate('b')` in one `act`; called twice.
- `The same choice twice is sent once`: with `key: byVariables`, `mutate('a')` twice in one `act`; called once.
- Extra tests (any names): a call made after settle but BEFORE the commit step is still dropped; a call after the commit step runs; the caller's `onSettled` throwing still releases; unmounting with a request in flight raises no error; the dropped call's `mutate`-level `onSuccess` is not called.
- Property test, three tests titled exactly `I1: While a call with key k is in flight, or its settled state has not been committed, another call with k never starts a second mutationFn`, `I2: Once every started call with key k has settled (success or error) and React has committed, the next call with k starts` and `I3: A call with key k is never dropped because of a call with a different key`. Each runs 200 sequences of 30 random steps from a seeded generator (`mulberry32(seed)` written in the test file, seeds 1 to 200), steps `call(k)` with `k` in `a`, `b`, `settle(k, ok | error)` (settles the oldest pending request of that key, if any) and `commit` (the fake-timer step). A model keeps, per key, `held` (true after an accepted call, false after a settle followed by a commit); after every step compare the number of `mutationFn` calls with the model (accepted calls = calls whose key was not held). I1 asserts a call on a held key adds nothing, I2 asserts a call on a released key adds one, I3 asserts a `b` call after `a` is accepted whenever `b` is not held. They drive the real hook, never a copy of its logic.
## Steps
1. Write the tests; run them and see them fail (the file does not exist yet, so create a stub that only exports a hook returning `useMutation` unchanged to see the double-call tests fail with 2 calls). Commit: `test(FB-1): useOnceMutation scenarios and invariants`
2. Implement until green; run the type check. Commit: `feat(FB-1): useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/shared/useOnceMutation.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The five scenario tests and the three `I<n>` tests exist with exact names and pass; the red commit comes first and shows the double-call tests failing.
- [ ] `git diff --stat` lists only the two files in Files.
- [ ] The hook has no `mutateAsync` in its result (the type check fails if a test reads it).
- [ ] In the hook, the release is not in `onSettled` itself and not in a `mutate`-level callback (read the code).
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "Invariants": a seeded loop in Vitest, test title `I<n>: <the sentence>`. Test names equal scenario names.
