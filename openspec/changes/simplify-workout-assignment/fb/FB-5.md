# FB-5 · Scenario names for three existing tests (fix round 1)
Dev: dev-1 · QE: qe-1 · Wave: 4 · Lane: [ui] · Tasks: 5.1, 5.2, 5.3 · Depends on: none (FB-1 to FB-4 are merged; branch from `change/simplify-workout-assignment`)

## Goal
Give three existing tests the exact names of the scenarios they cover, so every scenario of the change has a test with its name.

## Scenarios (test names, exact)
- Looking at a day (specs/workout-assignment/spec.md)
- The day's targets (specs/workout-assignment/spec.md)
- Everyone rests (specs/workout-assignment/spec.md)

## Contract
Rename only; the bodies do not change. In `apps/web/src/features/assignments/assign.test.tsx`:
| Old `it(...)` name | New `it(...)` name |
|---|---|
| `opens no editor until the leader starts a workout, whichever day the leader looks at` (line ~127) | `Looking at a day` |
| `the day card has one way to assign: every group and person training that day, the same every day` (line ~229) | `The day's targets` (write the string with double quotes: `"The day's targets"`) |
| `a day when everyone rests offers nothing to assign` (line ~181) | `Everyone rests` |

Put the old wording in a comment above each test, after the `// spec:` line, so the intent stays readable: `// spec: Looking at a day (was: opens no editor until the leader starts a workout, whichever day the leader looks at)`.
Update the `// spec:` header at the top of the file: wherever it quotes the three old names ("opens no editor…", "the day card has one way to assign…", "a day when everyone rests…"), quote the new names instead. Keep every other line of the header.

## Files
Edit: `apps/web/src/features/assignments/assign.test.tsx` · Touch nothing else.

## Pattern to follow
The tests already renamed in FB-2 in the same file ("Tapping a day in the plan", "A timed row"): the scenario name as the `it` name and a `// spec:` line above.

## Test rule
This is a rename, so there is no red run. One commit is enough: `test(FB-5): scenario names for looking at a day, the day's targets, everyone rests`. Before the commit, prove the rename: the three new names are found by `grep -n "Looking at a day\|The day's targets\|Everyone rests" apps/web/src/features/assignments/assign.test.tsx`, and the old names are only in the comments. Do not change any assertion, add or remove any `expect`, or reorder tests.

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/web -- src/features/assignments/assign.test.tsx` (expect the same count as before, 61 passed) · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `assign.test.tsx` changed; `git diff` shows only the three `it(...)` names, three comment lines and the header lines
- [ ] `grep -n "it(\"Looking at a day\|it('Looking at a day\|The day's targets\|Everyone rests"` finds exactly one test for each of the three names
- [ ] No `expect` line was added, removed or changed (`git diff | grep "^[-+].*expect"` is empty)
- [ ] 61 tests pass; type check passes; no `.skip`/`.only`
