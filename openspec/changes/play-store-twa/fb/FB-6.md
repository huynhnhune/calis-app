# FB-6 · Cross-file checks (fingerprint form, TWA host)
Dev: dev-2 · QE: qe-1 · Wave: 2 · Lane: [ui] · Tasks: 6.1, 6.2, 6.3, 6.4 · Depends on: FB-2, FB-3, FB-4

Wave 2 starts after the TL has merged FB-1 to FB-4 into `change/play-store-twa`. This card reads `assetlinks.json` (FB-2), `twa-manifest.json` (FB-3) and `docs/android-play.md` (FB-4).

**Open input (flag):** the real `*.pages.dev` host may still be unknown. The host test must accept both the literal `<pages-host>` and a real `*.pages.dev` host.

## Goal
Guard that the committed Android files agree with each other.

## Scenarios (test names, exact)
- Fingerprints have the SHA-256 form (specs/android-app/spec.md) · new
- Tester opens the Android app without an address bar (specs/android-app/spec.md) · new (automated guard; the phone part is manual **M4**)

## Contract (copied from design.md)
`apps/web/src/shared/androidCross.test.ts`:
- `Fingerprints have the SHA-256 form`: every fingerprint in the committed `apps/web/public/.well-known/assetlinks.json` matches `^([0-9A-F]{2}:){31}[0-9A-F]{2}$` (C5 rule 7); and `docs/android-play.md` contains the sentence `The first fingerprint is the Play app-signing key; an optional second fingerprint is the upload key.`
- `Tester opens the Android app without an address bar`: from `apps/android/twa-manifest.json` and the assetlinks file:
  - `packageId` equals assetlinks `target.package_name`
  - `display` is `standalone`
  - `host` is `<pages-host>` or matches `^[a-z0-9-]+\.pages\.dev$`
  - every URL field (`iconUrl`, `maskableIconUrl`, `monochromeIconUrl`, `webManifestUrl`, `fullScopeUrl`) starts with `https://${host}/`

## Files
Create: `apps/web/src/shared/androidCross.test.ts`
Edit: none. Touch nothing else.

## Pattern to follow
`apps/web/src/shared/privacy.test.ts`: header, `readFileSync(resolve(process.cwd(), …))`. Vitest's cwd is `apps/web`, so the repo root is `resolve(process.cwd(), '../..')`.

## Test setup
Plain Node: no mocks, no rendered tree. Header: `// spec: android-app (Asset links tie the site to the Android app, Android app opens the web app full screen) — change play-store-twa`.

## Steps
1. Write the two tests named as the scenarios. The files they read are already merged, so they pass at once (guards, not red-first). Prove each can fail: in a temp copy or by a one-line edit, break `packageId` and one fingerprint, see both tests fail, then restore with `git checkout -- <file>`. Commit: `test(FB-6): cross-file android checks`
2. Run the type check. There is no `feat` commit, because the scenarios already hold; say so in the hand-off.

## Commands
Test: `npm test -w @calis/web -- src/shared/androidCross.test.ts` · Type check: `npm run typecheck -w @calis/web`

## Reach
None (no screen).

## Acceptance (QE checks each line)
- [ ] The two test names equal the scenario names above, character for character.
- [ ] Mutation check: QE changes `packageId` in a temp copy or in the working tree to `vn.other.app` and sees `Tester opens the Android app without an address bar` fail; QE changes one assetlinks fingerprint to lower case and sees `Fingerprints have the SHA-256 form` fail; then restores both (`git checkout -- <file>`).
- [ ] `git diff --stat` shows only `apps/web/src/shared/androidCross.test.ts`.
- [ ] M4 (manual): not run by QE; the QE report says "M4 open".

## Rules that apply
- These tests must pass with the placeholder fingerprint and the placeholder host (they are part of `npm run check`).
- No new npm dependency.
