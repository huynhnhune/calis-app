# FB-2 · Asset links file, headers and check script
Dev: dev-2 · QE: qe-1 · Wave: 1 · Lane: [ui] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: none

**Prerequisite:** `change/play-store-twa` is rebased on a `main` that contains `change/ios-app-testflight` (the root `package.json` must have `check:knowledge`).

## Goal
Commit `assetlinks.json` with the placeholder fingerprint, pin its content type in `_headers`, and add `npm run check:assetlinks`, which rejects the placeholder (C3, C4, C5).

## Scenarios (test names, exact)
- Placeholder fingerprint fails the asset links check (specs/android-app/spec.md) · new
- Project check ignores the placeholder (specs/android-app/spec.md) · new
- Real fingerprint passes the asset links check (specs/android-app/spec.md) · new

## Contract (copied from design.md)
### C3. `apps/web/public/.well-known/assetlinks.json` (as committed)
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "vn.calislvt.app",
      "sha256_cert_fingerprints": [
        "00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00"
      ]
    }
  }
]
```
The placeholder is 32 pairs of `00` joined by colons. The first fingerprint is the Play app-signing key; an optional second is the upload key.

### C4. `apps/web/public/_headers` (new, exactly)
```
/.well-known/assetlinks.json
  Content-Type: application/json
```

### C5. `apps/web/scripts/check-assetlinks.mjs`
Root `package.json` gets one script: `"check:assetlinks": "node apps/web/scripts/check-assetlinks.mjs"`, added right after `check:knowledge`. The `check` script is **not** changed.

Interface: `node apps/web/scripts/check-assetlinks.mjs [file]`. Default `file` is `apps/web/public/.well-known/assetlinks.json`, resolved from the repository root. The repository root is the script's directory `../../..` (use `fileURLToPath(import.meta.url)`), so the result does not depend on the current working directory.

Validation, in order. On the first failure print one line to stderr and `process.exit(1)`:

| # | Rule | Message (`<file>` is the path as given or defaulted) |
|---|---|---|
| 1 | the file exists and parses as JSON | `assetlinks: <file>: cannot read or parse JSON` |
| 2 | it is an array of exactly 1 statement | `assetlinks: <file>: expected exactly one statement` |
| 3 | `relation` deep-equals `["delegate_permission/common.handle_all_urls"]` | `assetlinks: <file>: relation must be delegate_permission/common.handle_all_urls` |
| 4 | `target.namespace === "android_app"` | `assetlinks: <file>: namespace must be android_app` |
| 5 | `target.package_name === "vn.calislvt.app"` | `assetlinks: <file>: package_name must be vn.calislvt.app` |
| 6 | `sha256_cert_fingerprints` is an array of 1 or 2 strings | `assetlinks: <file>: expected 1 or 2 fingerprints` |
| 7 | each matches `^([0-9A-F]{2}:){31}[0-9A-F]{2}$` | `assetlinks: <file>: fingerprint <n> is not a SHA-256 (32 upper-case hex pairs joined by colons)` |
| 8 | none equals the placeholder (32 × `00`) | `assetlinks: <file>: fingerprint <n> is a placeholder; fill in the Play app-signing SHA-256 before inviting testers` |

`<n>` is 1-based. On success print to stdout `assetlinks: <file>: ok (1 Play app-signing key)` or `assetlinks: <file>: ok (1 Play app-signing key, 1 upload key)` and exit 0. Plain Node ESM, no dependency.

## Files
Create: `apps/web/public/.well-known/assetlinks.json`, `apps/web/public/_headers`, `apps/web/scripts/check-assetlinks.mjs`, `apps/web/src/shared/assetLinks.test.ts`
Edit: `package.json` (repo root; add `check:assetlinks` after `check:knowledge`; touch no other line)
Touch nothing else. `apps/web/scripts/` is created by FB-1 in the same wave: whichever dev creates the folder first is fine, the files do not overlap (git merges two new files in one folder cleanly).

## Pattern to follow
`scripts/okf_check.py` for the checker's shape (one message per failure, exit code 1). For the test file, `apps/web/src/shared/privacy.test.ts` (header comment, `readFileSync(resolve(process.cwd(), …))`). Vitest's cwd is `apps/web`, so the repo root is `resolve(process.cwd(), '../..')`.

## Test setup
Plain Node: no module mocks, no rendered tree. Header: `// spec: android-app (Asset links tie the site to the Android app, Testers invited only after asset links match) — change play-store-twa`. Run the script with `execFileSync(process.execPath, [scriptPath, ...])` where `scriptPath = resolve(root, 'apps/web/scripts/check-assetlinks.mjs')`.

- `Placeholder fingerprint fails the asset links check`: run the script with no argument (committed file). Expect it to throw; the error's `status` is 1; `stderr` contains `is a placeholder` and `assetlinks.json`.
- `Project check ignores the placeholder`: read root `package.json`; `scripts.check` does not contain `assetlinks`; the committed `assetlinks.json` fingerprint still equals the placeholder (32 × `00` joined by colons).
- `Real fingerprint passes the asset links check`: write the C3 structure into `os.tmpdir()` (use `mkdtempSync`) with the fingerprint `AB:` repeated to 32 pairs (`Array(32).fill('AB').join(':')`); run the script with that path; exit 0 and stdout contains `ok (1 Play app-signing key)`.

## Steps
1. Write the three tests named as the scenarios; run them and see them fail. Commit: `test(FB-2): asset links check`
2. Add the three files and the root script; run until green; run the type check. Commit: `feat(FB-2): asset links file, headers and check script`

## Commands
Test: `npm test -w @calis/web -- src/shared/assetLinks.test.ts` · Type check: `npm run typecheck -w @calis/web`

## Reach
None (no screen).

## Acceptance (QE checks each line)
- [ ] `assetlinks.json` equals C3 exactly (placeholder fingerprint, package `vn.calislvt.app`).
- [ ] `_headers` equals C4 exactly: two lines, the second indented by two spaces.
- [ ] `npm run check:assetlinks` from the repo root prints the `is a placeholder` line on stderr and exits 1 (`echo $?`). The same command from `apps/web` (`node ../../apps/web/scripts/check-assetlinks.mjs`) gives the same result.
- [ ] With a temp file that has 1 valid fingerprint the script exits 0 and prints `ok (1 Play app-signing key)`; with 2 valid fingerprints it prints `ok (1 Play app-signing key, 1 upload key)`.
- [ ] Each of rules 1–7 gives its exact message and exit 1 (QE tries at least rules 1, 2, 5 and 7 with a temp file).
- [ ] Root `package.json`: `scripts.check` is unchanged and has no `assetlinks`; `check:assetlinks` is the only added line.
- [ ] `git diff --stat` shows only the files in this card.

## Rules that apply
- `npm run check:assetlinks` is **not** part of `npm run check`: it must fail while the placeholder is live. Do not add it to `check`.
- No new npm dependency. No change to `src/` runtime code.
