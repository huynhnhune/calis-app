# FB-1 · Domain row helpers
Dev: dev-1 · QE: qe-1 · Wave: 1 · Lane: [ui] (packages/domain) · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none

## Goal
Add the pure helpers `unitWords`, `isCount`, `rowProblem`, `canMoveRow` and `moveRow` to `@calis/domain`, with unit tests.

## Scenarios (test names, exact)
Unit tests that back these scenarios (the component tests are in FB-2):
- A row counted in reps (specs/workout-assignment/spec.md) — `unitWords`
- A timed row (specs/workout-assignment/spec.md) — `unitWords`
- A combo row (specs/workout-assignment/spec.md) — `unitWords`
- A wrong number is pointed at (specs/workout-assignment/spec.md) — `isCount`, `rowProblem`
- Moving a row up (specs/workout-assignment/spec.md) — `moveRow`
- The ends of the list (specs/workout-assignment/spec.md) — `canMoveRow`

Test names to write in `rows.test.ts` (one `describe` per function), each preceded by a `// spec: workout-assignment / <scenario>` comment, plus a header comment listing the requirements:
- `unitWords`: "a row counted in reps says hiệp and rep", "a timed row says hiệp and giây", "a combo row says vòng and has no second word"
- `isCount`: "accepts whole numbers above zero", "rejects zero, negatives, decimals and NaN"
- `rowProblem`: "returns null for good numbers", "points at sets before reps", "points at reps", "a combo is only checked on its first number"
- `canMoveRow`: "the first row cannot move up", "the last row cannot move down", "a single row cannot move", "every other move is offered"
- `moveRow`: "moves a row up and keeps each row's exercise and numbers", "moves a row down", "a moved row takes the section of its new place", "out of range returns an unchanged copy" (and does not mutate the input)

## Contract (copied from design.md)
New file `packages/domain/src/rows.ts`, exported from `packages/domain/src/index.ts`:
```ts
import type { Unit } from './format';

/** Words beside a row's numbers. `reps` is null for a combo (one number, rounds). */
export function unitWords(unit: Unit): { sets: 'hiệp' | 'vòng'; reps: 'rep' | 'giây' | null };
// 'rep'   -> { sets: 'hiệp', reps: 'rep' }
// 's'     -> { sets: 'hiệp', reps: 'giây' }
// 'round' -> { sets: 'vòng', reps: null }

/** True for a whole number above zero. */
export function isCount(n: number): boolean;            // Number.isInteger(n) && n > 0

/** The first wrong number of a row, or null. Sets are checked before reps; a combo has no reps. */
export function rowProblem(row: { sets: number; reps: number; unit: Unit }): 'sets' | 'reps' | null;

/** Whether the row at `index` of `length` rows can move by `step`. */
export function canMoveRow(index: number, length: number, step: -1 | 1): boolean;
// step -1: index > 0; step 1: index < length - 1

/**
 * Moves a row one place. The two rows swap everything except `section`, which stays with its place,
 * so sections stay in order top to bottom. Out of range: returns a copy, unchanged.
 */
export function moveRow<T extends { section: string }>(rows: readonly T[], index: number, step: -1 | 1): T[];
```
`Unit` already exists in `packages/domain/src/format.ts` (`'rep' | 's' | 'round'`); check that it is exported, and if it is not, stop and tell the TL (do not edit `format.ts`).

## Files
Create: `packages/domain/src/rows.ts`, `packages/domain/src/rows.test.ts` · Edit: `packages/domain/src/index.ts` (add `export * from './rows';`) · Touch nothing else.

## Pattern to follow
`packages/domain/src/format.ts` and `format.test.ts`: plain exported functions with a one-line doc comment; tests in `describe`/`it` with a `// spec:` comment above each `it`.

## Steps
1. Write the tests named above in `rows.test.ts` (import from `./rows`); run them and see them fail. Commit: `test(FB-1): row helpers`
2. Implement `rows.ts`, export it from `index.ts`, run until green, then run the type check. Commit: `feat(FB-1): row helpers`

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/domain -- src/rows.test.ts` · Type check: `npm run typecheck -w @calis/domain`

## Acceptance (QE checks each line)
- [ ] `rows.ts` exports exactly the five functions with the signatures above, and `index.ts` re-exports them
- [ ] Only the three files in Files changed (`git diff --stat`)
- [ ] The `test(FB-1)` commit comes before the `feat(FB-1)` commit
- [ ] `unitWords('rep')`, `('s')`, `('round')` return the words in the contract
- [ ] `rowProblem` checks sets before reps and ignores reps for `unit: 'round'`
- [ ] `moveRow` swaps two rows but each place keeps its `section`; it does not mutate its input; out of range returns an unchanged copy
- [ ] Every test has the `// spec:` comment and the file has a header comment listing the requirements
- [ ] No `.skip`/`.only`, no `console.log`
- [ ] Test and type check commands above pass

## Rules that apply
- `knowledge/decisions` / design.md Decision 4: a row's section belongs to its place in the list; Decision 7: helpers are pure and live in `packages/domain`.
- Business rules stay out of the client beyond these presentation helpers; no new dependency.
