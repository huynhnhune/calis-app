# FB-2 · Domain cleanup (delete the move helpers)
Dev: dev-3 · QE: qe-1 · Wave: 2 · Lane: [ui] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: FB-1 (merged into `change/separate-assign-editor`)

## Goal
Delete `canMoveRow` and `moveRow` and their 9 unit tests from `packages/domain`: the stakeholder removed moving rows and nothing uses them any more.

## Scenarios (test names, exact)
None added. The requirement "Exercise rows can be moved" is REMOVED (specs/workout-assignment/spec.md); this FB deletes the tests of its three scenarios (`Moving a row up`, `The ends of the list`, `A moved row is an unsaved change`; the first two have unit tests here). The kept tests (`unitWords`, `isCount`, `rowProblem`) must stay green and unchanged.

## Contract (copied from design.md)
`packages/domain/src/rows.ts`: delete `canMoveRow` and `moveRow`. Keep `unitWords`, `isCount`, `rowProblem` unchanged. Change the first-line comment to `// Pure helpers for the workout assignment rows (unit words and wrong numbers).` `index.ts` keeps `export * from './rows';` (no edit).
`packages/domain/src/rows.test.ts`: delete the `describe('canMoveRow', …)` and `describe('moveRow', …)` blocks (9 tests), drop `canMoveRow` and `moveRow` from the import line, and delete the header lines `// - Moving a row up: moveRow` and `// - The ends of the list: canMoveRow`.

## Files
Edit: `packages/domain/src/rows.ts`, `packages/domain/src/rows.test.ts` · Touch nothing else.

## Pattern to follow
The files themselves: keep the style of the remaining tests.

## Steps
1. This FB deletes tests, so there is no red run. Edit `rows.test.ts` as in the Contract, run `npm test -w @calis/domain -- src/rows.test.ts` and see the remaining tests green (the import of `canMoveRow`/`moveRow` is gone, so nothing refers to them). Commit: `test(FB-2): drop the move-row tests`
2. Edit `rows.ts` as in the Contract. Run `grep -rn "canMoveRow\|moveRow" apps packages --include=*.ts --include=*.tsx` (excluding `node_modules`); it must print nothing. Run the type check. Commit: `feat(FB-2): delete canMoveRow and moveRow`

## Commands
`export PATH=/usr/local/bin:$PATH` first.
Test: `npm test -w @calis/domain` · Type check: `npm run typecheck`

## Acceptance (QE checks each line)
- [ ] Only `rows.ts` and `rows.test.ts` changed; the test commit comes before the feat commit
- [ ] `canMoveRow`, `moveRow` and the two header lines about them are gone; `unitWords`, `isCount`, `rowProblem` and their tests are unchanged (compare with `git diff`)
- [ ] The first line comment of `rows.ts` is exactly the one in the Contract
- [ ] The grep above finds no use anywhere
- [ ] `npm test -w @calis/domain` passes; the test count drops by exactly the tests in the two deleted `describe` blocks (QE reports the number before and after)
- [ ] `npm run typecheck` passes

## Rules that apply
- Dead exports invite a dev to wire them back (design.md Decision 7); git keeps them.
- No `.skip`/`.only`; do not weaken the kept tests.
