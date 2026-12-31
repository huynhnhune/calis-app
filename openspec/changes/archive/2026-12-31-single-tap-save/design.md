## Context

Bug, fast lane, no PO or SA: the TL wrote this design from the code and the installed TanStack source (`@tanstack/react-query` 5.108.4, `@tanstack/query-core` `build/modern/mutation.js`, `mutationObserver.js`, `notifyManager.js`). The cause of every case is the same: a button is locked by `isPending`, which reaches React after the mutation has been dispatched and notified (`notifyManager` schedules its flush with `setTimeout(cb, 0)`), so two taps in the same task both call `mutate`.

## What the library does (checked in the source)

- `MutationObserver.mutate` builds a new mutation on every call and drops the previous one from the observer: the hook's result and its `mutate`-level callbacks (`mutate(vars, { onSuccess, onSettled })`) follow only the latest call, and only while the component is mounted (`mutationObserver.js` lines 136-141 and `#notify`).
- The options-level `onSuccess`, `onError` and `onSettled` run for every mutation inside `Mutation.execute`, in this order: `onSuccess`, then `onSettled`, then the `success` dispatch (`mutation.js` 190-200); on an error `onError`, then `onSettled`, then the `error` dispatch (213-228). `onSettled` runs also when `onSuccess` throws. So options-level `onSettled` fires for every outcome but BEFORE the settled state reaches any component.
- Therefore the lock cannot be released in `onSettled` (a late tap would resend from a closure that still shows the old screen) and cannot be released from `mutate`-level callbacks (they are not called for a replaced mutation or after an unmount, so a lock could stay on for ever).

## Decisions

### D1. The hook, `apps/web/src/shared/useOnceMutation.ts`
Same call as `useMutation` (options object; nobody passes a `queryClient`), same result, with three differences: `mutate` drops a call that repeats the last accepted choice of a held slot; the options take two optional functions, `key?: (variables) => string` (the SLOT, default `''`: what the request is about, for example one exercise or one post) and `value?: (variables) => string` (the CHOICE within the slot, default `''`: so by default every repeat is a repeat); the result has no `mutateAsync` (nobody uses it, and an unguarded one would bypass the lock). Sketch (the dev fixes the generic types until the type check passes):

```ts
export const byVariables = (variables: unknown): string => JSON.stringify(variables) ?? '';

export function useOnceMutation<TData = unknown, TError = DefaultError, TVariables = void, TContext = unknown>(
  options: UseMutationOptions<TData, TError, TVariables, TContext> & {
    key?: (variables: TVariables) => string;
    value?: (variables: TVariables) => string;
  },
): Omit<UseMutationResult<TData, TError, TVariables, TContext>, 'mutateAsync'> {
  const { key, value, onSettled, ...rest } = options;
  const keyRef = useRef(key); keyRef.current = key;
  const valueRef = useRef(value); valueRef.current = value;
  const held = useRef(new Map<string, { value: string; inFlight: number }>());
  const settled = useRef(new Map<string, number>());
  const [, setTick] = useState(0);
  const slotOf = (v: TVariables) => keyRef.current?.(v) ?? '';
  const choiceOf = (v: TVariables) => valueRef.current?.(v) ?? '';
  const mutation = useMutation({
    ...rest,
    onSettled: async (...args) => {
      try { await onSettled?.(...args); }
      finally {
        const slot = slotOf(args[2]);
        setTimeout(() => setTimeout(() => {
          settled.current.set(slot, (settled.current.get(slot) ?? 0) + 1);
          setTick((t) => t + 1);
        }, 0), 0);
      }
    },
  });
  useEffect(() => {
    settled.current.forEach((count, slot) => {
      const h = held.current.get(slot);
      if (h && h.inFlight - count > 0) h.inFlight -= count; else held.current.delete(slot);
    });
    settled.current.clear();
  });
  const run = mutation.mutate;
  const mutate = useCallback((variables, callbacks) => {
    const slot = slotOf(variables), choice = choiceOf(variables);
    const h = held.current.get(slot);
    if (h && h.value === choice) return;
    if (h) { h.value = choice; h.inFlight += 1; } else held.current.set(slot, { value: choice, inFlight: 1 });
    run(variables, callbacks);
  }, [run]);
  const { mutateAsync, ...result } = mutation;
  return { ...result, mutate };
}
```

Rules: a call is dropped only when its slot is held AND its choice equals the last ACCEPTED choice of that slot; a different choice is accepted, becomes the last choice, and adds one to the slot's in-flight count. So A, A sends once; A, B sends both; A, B, A sends all three (the third differs from the last accepted choice B); A, B, B sends two. Each committed release subtracts the settles counted for the slot (two settles in one commit both count); the slot is forgotten at zero.

Why it is safe:
- The lock is a synchronous ref set before `run`, so two calls in one task cannot both pass.
- Release is two timers after `onSettled`, then a `setState`, then the release in an effect. The `success`/`error` dispatch happens right after `onSettled` and `notifyManager` flushes it with `setTimeout(0)` queued after the first of our timers; our second timer is queued when the first fires, so it runs after that flush, and our `setTick` is queued after the observer's own state update. React applies updates in order, so the render that runs our effect already contains the settled state and everything the site's `onSuccess` set (for example `setFile(null)`). A tap before that render still hits the lock.
- Never locked: `onSettled` runs for success, error, and an error thrown by `onSuccess`, `onMutate` or `mutationFn`; the release does not depend on the observer, so a mutation replaced by a call of another choice or slot still releases itself; a mutation that settles before React ever rendered `pending` still releases (the lock was taken at call time); every accepted call adds one and every settle subtracts one, so the count returns to zero. Unmount: the refs go with the component and the late `setState` on an unmounted component is a no-op. A mutation paused offline (`networkMode: 'online'`) keeps its lock until it resumes, exactly as `isPending` keeps the button disabled today.
- A call the lock drops runs none of its `mutate`-level callbacks. So no caller may keep a flag of its own that is released by such a callback (see D4).

### D2. Slot and choice
Default: no `key`, no `value`: one slot for the whole hook instance and every repeat dropped ("one at a time"). A `key` splits the hook into slots where different things are legitimate together (another post, another lesson, another exercise). A `value` names the choice within a slot where the person may legitimately change their mind while the first request is in flight (tick, untick, tick again; Tham gia then Không). Nothing is lost compared with today: today every call is sent; now only an immediate repeat of the last accepted choice is dropped. `byVariables` is the JSON of the variables, for `value` where the variables are the choice.

### D3. Invariants (property test in FB-1, seeded loop in Vitest)
- I1: A call that repeats the last accepted choice of a slot that still has a request in flight, or whose settled state is not yet committed, never starts a second `mutationFn`.
- I2: Once every accepted call of a slot has settled (success or error) and React has committed, the next call of that slot starts, whatever its choice.
- I3: A call is never dropped because of another slot, nor because of an earlier choice other than the last one: A, B, A in one slot starts three requests.
Test title format `I<n>: <the sentence>`. The property test drives the real hook with random sequences of `call(slot, choice)`, `settle(slot, ok | error)` and `commit` over slots `a` and `b` and choices `x` and `y`, 40 sequences of 30 steps per invariant (seeds 1 to 40, 41 to 80 and 81 to 120; reduced from 200 after QE to keep the file near 3 s, the mutant without the drop line still fails 6 tests) from a seeded generator, and compares the number of `mutationFn` calls with a model (per slot: last accepted choice and in-flight count). PGlite is not involved; the two-tabs case is out of scope (one lock per component instance).

### D4. Sites with their own flags
`PhotoPost` (`GroupScreen.tsx`, ref `posting`, reset in `onError`), `Challenges.tsx` (`leaveOnce`, released by a `mutate`-level `onSettled`) and `ChallengeLeadControls.tsx` (`removing`, `stopping`, same) would break next to the hook: their flag is released earlier or elsewhere than the hook's lock, so a tap in between sets the flag, the hook drops the call, and nothing releases the flag again. They are removed in the same FB that changes the site: the hook gives the same protection (and the retry after an error). Their tests (`single-photo-post.test.tsx`, `challenge-lead-controls.test.tsx`, the leave test in `challenge-polish.test.tsx`) must still pass unchanged.

### D5. Every write site (55), the lock chosen and why (`slot` = `key`, `choice` = `value`)
| Site | Variable | Lock | Why | FB |
|---|---|---|---|---|
| `features/assignments/AssignScreen.tsx:281` | `assign` | default (one slot, every repeat dropped) | a second Giao bài writes the same days again | FB-4 |
| `features/assignments/AssignScreen.tsx:297` | `remove` | default (one slot, every repeat dropped) | deleting a day twice | FB-4 |
| `features/assignments/AssignScreen.tsx:309` | `save` | default (one slot, every repeat dropped) | save as lesson: a second copy of the lesson | FB-4 |
| `features/assignments/LibraryPanel.tsx:48` | `duplicate` | slot `key: (id) => id` | copies of different lessons are legitimate together, the same lesson twice is the bug | FB-4 |
| `features/assignments/LibraryPanel.tsx:49` | `remove` | default (one slot, every repeat dropped) | delete confirm | FB-4 |
| `features/assignments/LibraryPanel.tsx:96` | `remove` | default (one slot, every repeat dropped) | delete confirm | FB-4 |
| `features/assignments/LibraryPanel.tsx:129` | `save` | default (one slot, every repeat dropped) | lesson or combo save: a second copy | FB-4 |
| `features/assignments/LibraryPanel.tsx:203` | `save` | default (one slot, every repeat dropped) | lesson or combo save: a second copy | FB-4 |
| `features/assignments/MembersPanel.tsx:25` | `defaults` | slot `key: ({ level }) => level`, choice `value: ({ days }) => JSON.stringify(days)` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/assignments/MembersPanel.tsx:94` | `level` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/assignments/MembersPanel.tsx:98` | `schedule` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/assignments/MembersPanel.tsx:144` | `level` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/assignments/MembersPanel.tsx:149` | `vice` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/assignments/MembersPanel.tsx:207` | `invite` | default (one slot, every repeat dropped) | Tạo mã mời: a second code | FB-6 |
| `features/calendar/WorkoutCard.tsx:26` | `tick` | slot `key: ({ i }) => String(i)`, choice `value: ({ done }) => String(done)` | one slot per exercise; tick, untick, tick again must all be sent, a repeat of the last choice is not | FB-5 |
| `features/calendar/WorkoutCard.tsx:34` | `skip` | slot `key: ({ i }) => String(i)` | one skip reason per exercise | FB-5 |
| `features/calendar/WorkoutCard.tsx:38` | `undo` | slot `key: (i) => String(i)` | one undo per exercise | FB-5 |
| `features/calendar/WorkoutCard.tsx:39` | `complete` | default (one slot, every repeat dropped) | completing the day twice | FB-5 |
| `features/calendar/CalendarScreen.tsx:31` | `checkIn` | default (one slot, every repeat dropped) | park check-in | FB-5 |
| `features/calendar/CalendarScreen.tsx:47` | `extra` | default (one slot, every repeat dropped) | Hoàn thành buổi tự tập | FB-5 |
| `features/calendar/CalendarScreen.tsx:56` | `confirm` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-5 |
| `features/calendar/CalendarScreen.tsx:225` | `poke` | slot `key: (id) => id` | poking two members is legitimate, the same member twice is not | FB-5 |
| `features/profile/NotificationSettings.tsx:23` | `enable` | default (one slot, every repeat dropped) | turn notifications on | FB-6 |
| `features/profile/NotificationSettings.tsx:37` | `disable` | default (one slot, every repeat dropped) | turn notifications off | FB-6 |
| `features/profile/ProfileScreen.tsx:59` | `advance` | slot `key: (skill) => skill` | two different skills are legitimate together | FB-6 |
| `features/profile/ProfileScreen.tsx:76` | `avatarUpload` | default (one slot, every repeat dropped) | one avatar upload | FB-6 |
| `features/profile/ProfileScreen.tsx:80` | `privacy` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/profile/ProfileScreen.tsx:111` | `goal` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-6 |
| `features/profile/ProfileScreen.tsx:340` | `save` | default (one slot, every repeat dropped) | save a metric or the training days | FB-6 |
| `features/profile/ProfileScreen.tsx:368` | `save` | default (one slot, every repeat dropped) | save a metric or the training days | FB-6 |
| `features/profile/ProfileScreen.tsx:369` | `reset` | default (one slot, every repeat dropped) | Theo lịch nhóm | FB-6 |
| `features/community/ChallengeEditForm.tsx:23` | `save` | default (one slot, every repeat dropped) | edit save | FB-3 |
| `features/community/GroupScreen.tsx:49` | `upload` | default (one slot, every repeat dropped) | one cover upload | FB-2 |
| `features/community/GroupScreen.tsx:98` | `react` | slot `key: ({ id, emoji }) => `${id}:${emoji}`` | reactions on two posts, or two emoji, are different choices | FB-2 |
| `features/community/GroupScreen.tsx:144` | `add` | slot `key: (text) => text` | two different comments are legitimate, the same text twice is the bug | FB-2 |
| `features/community/GroupScreen.tsx:179` | `post` | default (one slot, every repeat dropped) | Đăng ảnh; its `posting` ref goes (see D4) | FB-2 |
| `features/community/Challenges.tsx:91` | `join` | default (one slot, every repeat dropped) | Tham gia challenge | FB-3 |
| `features/community/Challenges.tsx:97` | `leave` | default (one slot, every repeat dropped) | its `leaveOnce` ref goes (see D4) | FB-3 |
| `features/community/Challenges.tsx:105` | `log` | default (one slot, every repeat dropped) | Check-in hôm nay and Ghi share one hook | FB-3 |
| `features/community/Challenges.tsx:106` | `after` | default (one slot, every repeat dropped) | one after photo | FB-3 |
| `features/community/Challenges.tsx:263` | `create` | default (one slot, every repeat dropped) | Tạo challenge | FB-3 |
| `features/community/ChallengeLeadControls.tsx:24` | `remove` | default (one slot, every repeat dropped) | its `removing` ref goes (see D4) | FB-3 |
| `features/community/ChallengeLeadControls.tsx:28` | `stop` | default (one slot, every repeat dropped) | its `stopping` ref goes (see D4) | FB-3 |
| `features/park-sessions/SessionsScreen.tsx:62` | `answer` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:119` | `answer` | choice `value: byVariables` | a different choice, including going back to an earlier one (A, B, A), is always sent; a repeat of the last accepted choice is not | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:122` | `checkIn` | default (one slot, every repeat dropped) | Check-in | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:123` | `cancel` | default (one slot, every repeat dropped) | Xác nhận hủy | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:124` | `restore` | default (one slot, every repeat dropped) | Khôi phục | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:126` | `addPhoto` | default (one slot, every repeat dropped) | one session photo | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:198` | `saveSchedule` | default (one slot, every repeat dropped) | Lưu lịch cố định | FB-5 |
| `features/park-sessions/SessionsScreen.tsx:202` | `add` | default (one slot, every repeat dropped) | Thêm buổi và báo cả nhóm | FB-5 |
| `features/onboarding/JoinGroup.tsx:14` | `join` | default (one slot, every repeat dropped) | Vào nhóm | FB-6 |
| `features/onboarding/SignIn.tsx:11` | `start` | default (one slot, every repeat dropped) | Google sign-in redirect | FB-6 |
| `shared/PhotoParts.tsx:38` | `remove` | default (one slot, every repeat dropped) | Xác nhận xóa | FB-2 |
| `shared/useSignOut.ts:9` | returned mutation | default (one at a time) | signing out twice | FB-6 |

Sites with a `choice` send a repeat of the last choice once and every other choice, including a return to an earlier one. A variable that carries a `File` is never used as a slot or a choice (a `File` serialises to `{}`): those sites use the default lock.

### D6. Prototype
No change. `prototype/index.html` handlers run synchronously and clear their own state in the same step, so a second tap does nothing; there is no request and no `isPending`. Demo and Chakra build stay as they are.

### D7. The check, `scripts/check_mutation_guard.mjs`
Walks `apps/web/src` (or the directory passed as the first argument, for the test), skips `shared/useOnceMutation.ts` and every `*.test.ts`/`*.test.tsx`, and exits 1 listing each file whose source matches `import\s+(type\s+)?\{[^}]*\buseMutation\b[^}]*\}\s+from\s+['"]@tanstack/react-query['"]`. Joined to the root `package.json` as `check:mutations`, run by `npm run check` right after `check:knowledge`. It is red on this branch's base (54 sites) and green once FB-2 to FB-6 are merged, so FB-7 is merged last. Its own test, `apps/web/src/shared/mutationGuardScript.test.ts`, runs the script on a temporary directory with one offending file (expects exit 1 and the file name), one file that imports `useMutationState` only (expects exit 0) and one file named `x.test.tsx` (expects exit 0).

## Manual checks

None needed: every claim is tested with a synchronous double click. A real fast double tap on a phone is a nice-to-have at integration.
