## Context

Bug, fast lane, no PO or SA: the TL wrote this design from the code and the installed TanStack source (`@tanstack/react-query` 5.108.4, `@tanstack/query-core` `build/modern/mutation.js`, `mutationObserver.js`, `notifyManager.js`). The cause of every case is the same: a button is locked by `isPending`, which reaches React after the mutation has been dispatched and notified (`notifyManager` schedules its flush with `setTimeout(cb, 0)`), so two taps in the same task both call `mutate`.

## What the library does (checked in the source)

- `MutationObserver.mutate` builds a new mutation on every call and drops the previous one from the observer: the hook's result and its `mutate`-level callbacks (`mutate(vars, { onSuccess, onSettled })`) follow only the latest call, and only while the component is mounted (`mutationObserver.js` lines 136-141 and `#notify`).
- The options-level `onSuccess`, `onError` and `onSettled` run for every mutation inside `Mutation.execute`, in this order: `onSuccess`, then `onSettled`, then the `success` dispatch (`mutation.js` 190-200); on an error `onError`, then `onSettled`, then the `error` dispatch (213-228). `onSettled` runs also when `onSuccess` throws. So options-level `onSettled` fires for every outcome but BEFORE the settled state reaches any component.
- Therefore the lock cannot be released in `onSettled` (a late tap would resend from a closure that still shows the old screen) and cannot be released from `mutate`-level callbacks (they are not called for a replaced mutation or after an unmount, so a lock could stay on for ever).

## Decisions

### D1. The hook, `apps/web/src/shared/useOnceMutation.ts`
Same call as `useMutation` (options object, optional `queryClient` is not needed: nobody passes one), same result, with three differences: `mutate` ignores a call whose lock key is held; the options take an optional `key?: (variables) => string`; the result has no `mutateAsync` (nobody uses it, and an unguarded one would bypass the lock). Sketch (the dev fixes the generic types until the type check passes):

```ts
export const byVariables = (variables: unknown): string => JSON.stringify(variables) ?? '';

export function useOnceMutation<TData = unknown, TError = DefaultError, TVariables = void, TContext = unknown>(
  options: UseMutationOptions<TData, TError, TVariables, TContext> & { key?: (variables: TVariables) => string },
): Omit<UseMutationResult<TData, TError, TVariables, TContext>, 'mutateAsync'> {
  const { key, onSettled, ...rest } = options;
  const keyRef = useRef(key); keyRef.current = key;
  const held = useRef(new Set<string>());
  const settled = useRef(new Set<string>());
  const [, setTick] = useState(0);
  const lockOf = (variables: TVariables) => keyRef.current?.(variables) ?? '';
  const mutation = useMutation({
    ...rest,
    onSettled: async (...args) => {
      try { await onSettled?.(...args); }
      finally {
        const k = lockOf(args[2]);
        setTimeout(() => setTimeout(() => { settled.current.add(k); setTick((t) => t + 1); }, 0), 0);
      }
    },
  });
  useEffect(() => { settled.current.forEach((k) => held.current.delete(k)); settled.current.clear(); });
  const run = mutation.mutate;
  const mutate = useCallback((variables, callbacks) => {
    const k = lockOf(variables);
    if (held.current.has(k)) return;
    held.current.add(k);
    run(variables, callbacks);
  }, [run]);
  const { mutateAsync, ...result } = mutation;
  return { ...result, mutate };
}
```

Why it is safe:
- The lock is a synchronous ref set before `run`, so two calls in one task cannot both pass.
- Release is two timers after `onSettled`, then a `setState`, then the release in an effect. The `success`/`error` dispatch happens right after `onSettled` and `notifyManager` flushes it with `setTimeout(0)` queued after the first of our timers; our second timer is queued when the first fires, so it runs after that flush, and our `setTick` is queued after the observer's own state update. React applies updates in order, so the render that runs our effect already contains the settled state and everything the site's `onSuccess` set (for example `setFile(null)`). A tap before that render still hits the lock.
- Never locked: `onSettled` runs for success, error, and an error thrown by `onSuccess`, `onMutate` or `mutationFn`; the release does not depend on the observer, so a mutation replaced by a different-key call still releases its own key; a mutation that settles before React ever rendered `pending` still releases (the lock was taken at call time). Unmount: the refs go with the component and the late `setState` on an unmounted component is a no-op. A mutation paused offline (`networkMode: 'online'`) keeps its lock until it resumes, exactly as `isPending` keeps the button disabled today.
- A call the lock drops runs none of its `mutate`-level callbacks. So no caller may keep a flag of its own that is released by such a callback (see D4).

### D2. The key
Default: no `key`, one lock for the whole hook instance ("one at a time"). A `key` is given only where different values are legitimate together and none may be lost compared with today; the table says which (`byVariables` is the JSON of the variables). Two taps with the same key before the first finishes send once; different keys both send, as today.

### D3. Invariants (property test in FB-1, seeded loop in Vitest)
- I1: While a call with key k is in flight, or its settled state has not been committed, another call with k never starts a second `mutationFn`.
- I2: Once every started call with key k has settled (success or error) and React has committed, the next call with k starts.
- I3: A call with key k is never dropped because of a call with a different key.
Test title format `I<n>: <the sentence>`. The property test drives the real hook with random sequences of `call(k)`, `settle(k, ok | error)` and `commit` over keys `a` and `b`, 200 sequences of 30 steps from a seeded generator, and compares the number of `mutationFn` calls with a model of the three rules. PGlite is not involved; the two-tabs case is out of scope (one lock per component instance).

### D4. Sites with their own flags
`PhotoPost` (`GroupScreen.tsx`, ref `posting`, reset in `onError`), `Challenges.tsx` (`leaveOnce`, released by a `mutate`-level `onSettled`) and `ChallengeLeadControls.tsx` (`removing`, `stopping`, same) would break next to the hook: their flag is released earlier or elsewhere than the hook's lock, so a tap in between sets the flag, the hook drops the call, and nothing releases the flag again. They are removed in the same FB that changes the site: the hook gives the same protection (and the retry after an error). Their tests (`single-photo-post.test.tsx`, `challenge-lead-controls.test.tsx`, the leave test in `challenge-polish.test.tsx`) must still pass unchanged.

### D5. Every write site (54), the lock chosen and why
| Site | Variable | Lock | Why | FB |
|---|---|---|---|---|
| `features/assignments/AssignScreen.tsx:281` | `assign` | default (one at a time) | a second Giao bài writes the same days again | FB-4 |
| `features/assignments/AssignScreen.tsx:297` | `remove` | default (one at a time) | deleting a day twice | FB-4 |
| `features/assignments/AssignScreen.tsx:309` | `save` | default (one at a time) | save as lesson: a second copy of the lesson | FB-4 |
| `features/assignments/LibraryPanel.tsx:48` | `duplicate` | keyed `(id) => id` | copies of different lessons are legitimate together, the same lesson twice is the bug | FB-4 |
| `features/assignments/LibraryPanel.tsx:49` | `remove` | default (one at a time) | delete confirm | FB-4 |
| `features/assignments/LibraryPanel.tsx:96` | `remove` | default (one at a time) | delete confirm | FB-4 |
| `features/assignments/LibraryPanel.tsx:129` | `save` | default (one at a time) | lesson or combo save: a second copy | FB-4 |
| `features/assignments/LibraryPanel.tsx:203` | `save` | default (one at a time) | lesson or combo save: a second copy | FB-4 |
| `features/assignments/MembersPanel.tsx:25` | `defaults` | keyed `byVariables` | different level or days choices are not lost | FB-6 |
| `features/assignments/MembersPanel.tsx:94` | `level` | keyed `byVariables` | different level choices are not lost | FB-6 |
| `features/assignments/MembersPanel.tsx:98` | `schedule` | keyed `byVariables` | different day choices are not lost | FB-6 |
| `features/assignments/MembersPanel.tsx:144` | `level` | keyed `byVariables` | different level choices are not lost | FB-6 |
| `features/assignments/MembersPanel.tsx:149` | `vice` | keyed `byVariables` | on and off are different choices | FB-6 |
| `features/assignments/MembersPanel.tsx:207` | `invite` | default (one at a time) | Tạo mã mời: a second code | FB-6 |
| `features/calendar/WorkoutCard.tsx:26` | `tick` | keyed `({ i, done }) => `${i}:${done}`` | different exercises, or tick then untick of one, must both be sent | FB-5 |
| `features/calendar/WorkoutCard.tsx:34` | `skip` | keyed `({ i }) => String(i)` | one skip reason per exercise | FB-5 |
| `features/calendar/WorkoutCard.tsx:38` | `undo` | keyed `(i) => String(i)` | one undo per exercise | FB-5 |
| `features/calendar/WorkoutCard.tsx:39` | `complete` | default (one at a time) | completing the day twice | FB-5 |
| `features/calendar/CalendarScreen.tsx:31` | `checkIn` | default (one at a time) | park check-in | FB-5 |
| `features/calendar/CalendarScreen.tsx:47` | `extra` | default (one at a time) | Hoàn thành buổi tự tập | FB-5 |
| `features/calendar/CalendarScreen.tsx:56` | `confirm` | keyed `byVariables` | park, self, rest and Đổi are different choices; none may be lost | FB-5 |
| `features/calendar/CalendarScreen.tsx:225` | `poke` | keyed `(id) => id` | poking two members is legitimate, the same member twice is not | FB-5 |
| `features/profile/NotificationSettings.tsx:23` | `enable` | default (one at a time) | turn notifications on | FB-6 |
| `features/profile/NotificationSettings.tsx:37` | `disable` | default (one at a time) | turn notifications off | FB-6 |
| `features/profile/ProfileScreen.tsx:59` | `advance` | keyed `(skill) => skill` | two different skills are legitimate together | FB-6 |
| `features/profile/ProfileScreen.tsx:76` | `avatarUpload` | default (one at a time) | one avatar upload | FB-6 |
| `features/profile/ProfileScreen.tsx:80` | `privacy` | keyed `byVariables` | different choices are not lost | FB-6 |
| `features/profile/ProfileScreen.tsx:111` | `goal` | keyed `byVariables` | different goals are not lost | FB-6 |
| `features/profile/ProfileScreen.tsx:340` | `save` | default (one at a time) | save a metric or the training days | FB-6 |
| `features/profile/ProfileScreen.tsx:368` | `save` | default (one at a time) | save a metric or the training days | FB-6 |
| `features/profile/ProfileScreen.tsx:369` | `reset` | default (one at a time) | Theo lịch nhóm | FB-6 |
| `features/community/ChallengeEditForm.tsx:23` | `save` | default (one at a time) | edit save | FB-3 |
| `features/community/GroupScreen.tsx:49` | `upload` | default (one at a time) | one cover upload | FB-2 |
| `features/community/GroupScreen.tsx:98` | `react` | keyed `({ id, emoji }) => `${id}:${emoji}`` | reactions on two posts, or two emoji, are different choices | FB-2 |
| `features/community/GroupScreen.tsx:144` | `add` | keyed `(text) => text` | two different comments are legitimate, the same text twice is the bug | FB-2 |
| `features/community/GroupScreen.tsx:179` | `post` | default (one at a time) | Đăng ảnh; its `posting` ref goes (see D4) | FB-2 |
| `features/community/Challenges.tsx:91` | `join` | default (one at a time) | Tham gia challenge | FB-3 |
| `features/community/Challenges.tsx:97` | `leave` | default (one at a time) | its `leaveOnce` ref goes (see D4) | FB-3 |
| `features/community/Challenges.tsx:105` | `log` | default (one at a time) | Check-in hôm nay and Ghi share one hook | FB-3 |
| `features/community/Challenges.tsx:106` | `after` | default (one at a time) | one after photo | FB-3 |
| `features/community/Challenges.tsx:263` | `create` | default (one at a time) | Tạo challenge | FB-3 |
| `features/community/ChallengeLeadControls.tsx:24` | `remove` | default (one at a time) | its `removing` ref goes (see D4) | FB-3 |
| `features/community/ChallengeLeadControls.tsx:28` | `stop` | default (one at a time) | its `stopping` ref goes (see D4) | FB-3 |
| `features/park-sessions/SessionsScreen.tsx:62` | `answer` | keyed `byVariables` | Tham gia and Không are different choices; none may be lost | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:119` | `answer` | keyed `byVariables` | Tham gia and Không are different choices; none may be lost | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:122` | `checkIn` | default (one at a time) | Check-in | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:123` | `cancel` | default (one at a time) | Xác nhận hủy | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:124` | `restore` | default (one at a time) | Khôi phục | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:126` | `addPhoto` | default (one at a time) | one session photo | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:198` | `saveSchedule` | default (one at a time) | Lưu lịch cố định | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:202` | `add` | default (one at a time) | Thêm buổi và báo cả nhóm | FB-5 |
| `features/onboarding/JoinGroup.tsx:14` | `join` | default (one at a time) | Vào nhóm | FB-6 |
| `features/onboarding/SignIn.tsx:11` | `start` | default (one at a time) | Google sign-in redirect | FB-6 |
| `shared/PhotoParts.tsx:38` | `remove` | default (one at a time) | Xác nhận xóa | FB-2 |

`byVariables` sites send the same choice once and different choices both. Variables that carry a `File` are never keyed (a `File` serialises to `{}`), they use the default lock.

### D6. Prototype
No change. `prototype/index.html` handlers run synchronously and clear their own state in the same step, so a second tap does nothing; there is no request and no `isPending`. Demo and Chakra build stay as they are.

### D7. The check, `scripts/check_mutation_guard.mjs`
Walks `apps/web/src` (or the directory passed as the first argument, for the test), skips `shared/useOnceMutation.ts` and every `*.test.ts`/`*.test.tsx`, and exits 1 listing each file whose source matches `import\s+(type\s+)?\{[^}]*\buseMutation\b[^}]*\}\s+from\s+['"]@tanstack/react-query['"]`. Joined to the root `package.json` as `check:mutations`, run by `npm run check` right after `check:knowledge`. It is red on this branch's base (54 sites) and green once FB-2 to FB-6 are merged, so FB-7 is merged last. Its own test, `apps/web/src/shared/mutationGuardScript.test.ts`, runs the script on a temporary directory with one offending file (expects exit 1 and the file name), one file that imports `useMutationState` only (expects exit 0) and one file named `x.test.tsx` (expects exit 0).

## Manual checks

None needed: every claim is tested with a synchronous double click. A real fast double tap on a phone is a nice-to-have at integration.
