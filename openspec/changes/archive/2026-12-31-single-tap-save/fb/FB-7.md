# FB-7 · The check: no `useMutation` outside the hook
Dev: dev-3 · QE: qe-1 · Wave: 3 · Lane: [ui] (script and `package.json`) · Tasks: 7.1, 7.2, 7.3, 7.4 · Depends on: none (the script and its test do not need the sites replaced; merge it LAST, after FB-2 to FB-6, because `npm run check` is red until every site is replaced)
## Goal
Add the script that fails when a file other than the hook imports `useMutation` from `@tanstack/react-query`, and join it to `npm run check`.
## Scenarios (test names, exact)
None from `specs/app-shell/spec.md`: this card is the check for the escaped defect; its tests are named below.
## Escaped
Should have been caught by: a script (the defect is a coding pattern, so a script beats a test) · Check added here: `scripts/check_mutation_guard.mjs`, red on the code before the fix (54 sites listed), green after FB-2 to FB-6.
## Contract (copied from design.md, D7)
`scripts/check_mutation_guard.mjs` (Node ESM, no dependencies): `node scripts/check_mutation_guard.mjs [dir]`, default `apps/web/src`. Walks `dir` recursively over `.ts` and `.tsx` files; skips any file whose path ends with `shared/useOnceMutation.ts` and any file ending `.test.ts` or `.test.tsx`; a file offends when its text matches `/import\s+(type\s+)?\{[^}]*\buseMutation\b[^}]*\}\s+from\s+['"]@tanstack\/react-query['"]/`. Prints `<path>` for each offender and `n files import useMutation outside useOnceMutation` and exits 1; prints `ok` and exits 0 when there are none. Root `package.json`: add `"check:mutations": "node scripts/check_mutation_guard.mjs"` and put `npm run check:mutations &&` right after `npm run check:knowledge &&` in `"check"`.
## Files
Create: `scripts/check_mutation_guard.mjs`, `apps/web/src/shared/mutationGuardScript.test.ts` · Edit: `package.json` (root) · Touch nothing else.
## Pattern to follow
`apps/web/scripts/check-assetlinks.mjs` (a small Node check script) and `package.json` scripts block (`check:assetlinks`).
## Test setup
Vitest in node: `mutationGuardScript.test.ts` writes files into `fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'))`, runs `spawnSync('node', ['scripts/check_mutation_guard.mjs', dir], { cwd: repoRoot })` (the repo root is three levels up from the test file; use `fileURLToPath(new URL('../../../../', import.meta.url))`) and removes the directory in `afterEach`. Tests (names exact): `Importing useMutation outside the hook fails the check` (a file `a.tsx` with `import { useMutation, useQueryClient } from '@tanstack/react-query';` → exit 1, stdout names `a.tsx`; also the multi-line form of the same import), `Importing useMutationState only passes the check`, `A test file may import useMutation` (`x.test.tsx`), `The hook itself may import useMutation` (`shared/useOnceMutation.ts`).
## Steps
1. Write the test; run it and see it fail (the script does not exist). Run the script by hand on the unchanged tree after step 2 and keep its output (54 sites: it must exit 1). Commit: `test(FB-7): mutation guard script`
2. Write the script and the `package.json` lines; run the test; run `export PATH=/usr/local/bin:$PATH && node scripts/check_mutation_guard.mjs` on this branch alone and paste its first lines and exit code into your report (red is expected until the other FBs are merged). Commit: `feat(FB-7): check that writes go through useOnceMutation`
## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/shared/mutationGuardScript.test.ts` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck` · Lint: none (no linter; this script is the lint)
## Acceptance (QE checks each line)
- [ ] The four tests exist with exact names and pass; the red commit comes first.
- [ ] `node scripts/check_mutation_guard.mjs` on the FB branch (code before the fix) exits 1 and lists the offending files; on the change branch after FB-2 to FB-6 are merged it prints `ok` and exits 0 (QE runs it after the TL's merge note, or on a scratch merge).
- [ ] `package.json` `check` runs `check:mutations` right after `check:knowledge`; `git diff --stat` lists only the three files in Files.
- [ ] No `.skip`/`.only`, no `console.*` in the test, no TODO.
## Rules that apply
- CLAUDE.md: a script added for an escaped defect goes in `scripts/` and joins `npm run check`; from then on it is the card's Lint command.
