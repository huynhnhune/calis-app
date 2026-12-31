# FB-1 · The `useOnceMutation` hook and its tests
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none
## Goal
Create the shared hook that replaces `useMutation` at every write site, with the property test of its three invariants.
## Scenarios (test names, exact; specs/app-shell/spec.md)
- Quick second tap sends nothing more · new
- Tapping again after a success sends again · new
- Tapping again after a failure sends again · new
- A different choice is still sent · new
- Going back to the first choice is still sent · new
- The same choice twice is sent once · new
## Invariants
- I1: A call that repeats the last accepted choice of a slot that still has a request in flight, or whose settled state is not yet committed, never starts a second `mutationFn`. · events: call, settle, commit
- I2: Once every accepted call of a slot has settled (success or error) and React has committed, the next call of that slot starts, whatever its choice. · events: call, settle(ok or error), commit
- I3: A call is never dropped because of another slot, nor because of an earlier choice other than the last one: A, B, A in one slot starts three requests. · events: call(slot, choice), settle
## Contract (copied from design.md, D1 to D3)
Create `apps/web/src/shared/useOnceMutation.ts` exporting `useOnceMutation` and `byVariables` exactly as the sketch in design.md D1 (read it first, with D2). Rules the code must keep: the lock is a synchronous `useRef<Map<slot, { value, inFlight }>>` updated before calling the underlying `mutate`; a call is dropped only when its slot is held AND its choice equals the slot's last accepted choice; an accepted call sets the last choice and adds one to `inFlight`; the release is `onSettled` → `setTimeout` → `setTimeout` → count the settle per slot in a `Map<slot, number>` (two settles of one slot in one commit both count) and `setState` → a `useEffect` (no dependency list) subtracts the counts and deletes a slot at zero; a dropped call does nothing and does not call the caller's `mutate`-level callbacks; the result has no `mutateAsync`; the caller's own `onSettled` is awaited first and a throw in it must still release (`try`/`finally`); `key` is read from a ref so a new closure each render works. Types: `UseMutationOptions & { key?: (variables: TVariables) => string; value?: (variables: TVariables) => string }`; fix generic typing until `npm run typecheck` passes; no `any` unless unavoidable, no comments except one short doc line per export (as `apps/web/src/shared/photos.ts`).
## Files
Create: `apps/web/src/shared/useOnceMutation.ts`, `apps/web/src/shared/useOnceMutation.test.tsx` · Edit: none · Touch nothing else.
## Pattern to follow
Hook tests in `apps/web/src/shared/signOut.test.tsx` for the `QueryClientProvider` wrapper; `apps/web/src/features/community/single-photo-post.test.tsx` for the synchronous `act` double call. Header line: `// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save`.
## Test setup
`renderHook` from `@testing-library/react` with a wrapper that provides a fresh `QueryClient` (`defaultOptions: { mutations: { retry: false } }`); `mutationFn: vi.fn(() => new Promise((resolve, reject) => { pending.push({ resolve, reject }); }))` so the test settles it by hand. Fire two calls in one step: `act(() => { result.current.mutate('x'); result.current.mutate('x'); })`. Use `vi.useFakeTimers()` and make the commit step `await act(async () => { await vi.runAllTimersAsync(); })`.
- `Quick second tap sends nothing more`: two calls with no key in one `act`; `mutationFn` called once.
- `Tapping again after a success sends again`: one call, resolve it, commit, call again; called twice.
- `Tapping again after a failure sends again`: same with `reject(new Error('x'))`; called twice; also assert the hook did not throw.
- `A different choice is still sent`: with `value: byVariables`, `mutate('a')` and `mutate('b')` in one `act`; called twice.
- `Going back to the first choice is still sent`: with `value: byVariables`, `mutate('a')`, `mutate('b')`, `mutate('a')` in one `act`; called three times (this is the test that fails if the lock were keyed by value alone).
- `The same choice twice is sent once`: with `value: byVariables`, `mutate('a')` twice in one `act`; called once; and `mutate('a')`, `mutate('b')`, `mutate('b')` called twice.
- Extra tests (any names): two slots (`key: (v) => v.slot`) never block each other; a call made after settle but BEFORE the commit step is still dropped; a call after the commit step runs; the caller's `onSettled` throwing still releases; unmounting with a request in flight raises no error; the dropped call's `mutate`-level `onSuccess` is not called.
- Property test, three tests titled exactly `I1: A call that repeats the last accepted choice of a slot that still has a request in flight, or whose settled state is not yet committed, never starts a second mutationFn`, `I2: Once every accepted call of a slot has settled (success or error) and React has committed, the next call of that slot starts, whatever its choice` and `I3: A call is never dropped because of another slot, nor because of an earlier choice other than the last one: A, B, A in one slot starts three requests`. Each runs 40 sequences of 30 random steps from a seeded generator (`mulberry32(seed)` written in the test file, 40 seeds per invariant; 200 was cut to 40 after QE to keep the file near 3 s) against the real hook configured with `key: (v) => v.slot, value: (v) => v.choice`; steps are `call(slot, choice)` with `slot` in `a`, `b` and `choice` in `x`, `y`, `settle(slot, ok | error)` (settles the oldest pending request of that slot, if any) and `commit` (the fake-timer step). The model keeps per slot `{ last, inFlight }`: a call is accepted unless the slot is held and `last` equals its choice; accepting sets `last` and adds one; a settle followed by a commit subtracts one and forgets the slot at zero. After every step compare the number of `mutationFn` calls with the number the model accepted. I1 asserts every dropped call repeated the last choice of a held slot, I2 asserts that after all accepted calls of a slot settled and a commit the next call is accepted, I3 asserts that a call with a different slot or a different choice than the last is accepted. They drive the real hook, never a copy of its logic.
## Steps
1. Write the tests; run them and see them fail (the file does not exist yet, so create a stub that only exports a hook returning `useMutation` unchanged to see the double-call tests fail with 2 calls). Commit: `test(FB-1): useOnceMutation scenarios and invariants`
2. Implement until green; run the type check. Commit: `feat(FB-1): useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/shared/useOnceMutation.test.tsx` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] The six scenario tests and the three `I<n>` tests exist with exact names and pass; the red commit comes first and shows the double-call tests failing.
- [ ] `git diff --stat` lists only the two files in Files.
- [ ] The hook has no `mutateAsync` in its result (the type check fails if a test reads it).
- [ ] In the hook, the release is not in `onSettled` itself and not in a `mutate`-level callback (read the code).
- [ ] No `.skip`/`.only`, no `console.*`, no TODO.
## Rules that apply
- CLAUDE.md "Invariants": a seeded loop in Vitest, test title `I<n>: <the sentence>`. Test names equal scenario names.
