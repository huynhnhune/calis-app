# FB-4 · Maintainer guide for Google Play
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: docs (guide and README; one test file under `[ui]`) · Tasks: 4.1, 4.2, 4.3, 4.4 · Depends on: none

dev-3 does this card after FB-3 (the two share no file). It may also start from the same worktree base.

**Prerequisite:** `change/play-store-twa` is rebased on a `main` that contains `change/ios-app-testflight` (`README.md` must have `## iOS app`).

**Open input (flag):** `<pages-host>` stays as the literal text in the guide. Do not invent a host.

## Goal
Write `docs/android-play.md` (C9) and the README section `## Android app` (C10).

## Scenarios (test names, exact)
- Guide lists the steps in order (specs/android-app/spec.md) · new
- Guide covers Play's App content (specs/android-app/spec.md) · new
- Guide explains the 12-tester rule is not about the group (specs/android-app/spec.md) · new
- Maintainer builds and uploads from the guide (specs/android-app/spec.md) · manual **M18** (maintainer's machine with a JDK); no test

## Contract (copied from design.md)
### C9. `docs/android-play.md` (new, English, Vietnamese UI labels quoted)
H1: `# Android app on Google Play (internal testing)`. The H2 headings are exactly these, in this order. Tests find them by text.

1. `## Before you start` covers:
   - Prerequisites: this change merged and the site deployed (asked first), so that `https://<pages-host>/manifest.webmanifest` and the four icons are live. Bubblewrap downloads them.
   - Replace `<pages-host>` in `apps/android/twa-manifest.json`.
   - Toolchain: `npx @bubblewrap/cli@1.28.1 doctor`, which on first run offers to install the JDK and Android SDK into `~/.bubblewrap`.
   - **Target API level.** Use exactly this sentence: `This build targets API level 36 (Android 16); check Play Console's target API requirement before every upload and move to a newer pinned Bubblewrap when it rises.`
   - The advice: keep either the Chrome-installed web app or the Android app on a phone, not both.
2. `## 1. Play Console account and verification`: one-time 25 USD, identity verification, Android-device verification, and the stakeholder as owner.
3. `## 2. Upload key and its backup`:
   - Create the key with `keytool -genkeypair -v -keystore apps/android/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`. `keytool` is in the Bubblewrap JDK.
   - Keep the password and a copy in a password manager, plus one offline copy.
   - The file is git-ignored. Never commit it.
   - A lost upload key is reset through Play support.
4. `## 3. Build the Android bundle`: `cd apps/android`, then `npx @bubblewrap/cli@1.28.1 update --skipVersionUpgrade` (first build only), then `npx @bubblewrap/cli@1.28.1 build`. The output is `app-release-bundle.aab`.
5. `## 4. First upload to internal testing`: create the app (default language Vietnamese, app, free), turn on Play App Signing, then upload the `.aab` to Internal testing.
6. `## 5. App content`. It must contain each of these phrases:
   - `Privacy policy`, with the URL `https://<pages-host>/privacy`
   - `Data safety`, listing `name`, `email`, `profile photo`, `body metrics` (declared as `Health and fitness`), `uploaded photos`, `push subscription`
   - `Content rating`
   - `Target audience`
   - `Health apps declaration`
7. `## 6. Copy the app-signing SHA-256`: Play Console → Test and release → App integrity → App signing → "App signing key certificate" → SHA-256.
8. `## 7. Fill in the asset links file`:
   - Replace the placeholder in `apps/web/public/.well-known/assetlinks.json`. Use exactly this sentence: `The first fingerprint is the Play app-signing key; an optional second fingerprint is the upload key.`
   - Then `npm run check:assetlinks` must print `ok`.
9. `## 8. Deploy the site (asked first)`: then `curl -sI https://<pages-host>/.well-known/assetlinks.json` shows `200` and `content-type: application/json`.
10. `## 9. Check on a phone`: the checklist M4, M5, M7–M14 (see below), in plain steps. A part that fails is used through the web version.
11. `## 10. Invite testers`: an email list, the members' Gmail addresses, and the opt-in link shared in the group chat.
12. `## 11. Add a tester`: add the Gmail to the list and send the opt-in link. No new build is needed. This is how the 11th or 12th member joins.
13. `## 12. Ship a new Android build`: needed only when `twa-manifest.json`, the icons or Bubblewrap change. Run `npx @bubblewrap/cli@1.28.1 update` (raises `appVersionCode`), then `build`, upload, and commit `twa-manifest.json`. Web changes need no new build.
14. `## Play's 12-tester rule`. Use exactly this sentence: `Play's "12 testers for 14 days" rule applies only to production access for new personal accounts; it is out of scope here and is not about the group's 12 members. Internal testing allows up to 100 testers.`

The phone checklist in `## 9. Check on a phone` (each a plain step with an expected result):
- M4 Open the app from its icon: no address bar, sign-in screen with `Đăng nhập bằng Google` or `Lịch` if already signed in.
- M5 (before step 8, placeholder live) the address bar shows: asset links mismatch.
- M7 Airplane mode: Chrome's own offline screen, as the web app in Chrome.
- M8 Disable Chrome in Settings: the app still opens (with an address bar).
- M9 Sign in with Google works inside the app.
- M10 A Google account outside the group sees only the code entry.
- M11 `Bật thông báo` asks Android's notification permission once and a notification arrives; note how the large icon looks.
- M12 A fresh install shows no permission prompt on open.
- M13 Tapping a notification with the app closed opens the Android app.
- M14 With both the Chrome web app and the Android app installed, one notification arrives.

### C10. `README.md`
Add a section `## Android app` immediately before `## Workflow for every change` (after `## iOS app`). Two sentences: the Android app is a Trusted Web Activity of the live site (see `knowledge/decisions/android-shell.md`), and every step is in `docs/android-play.md` and needs the maintainer.

## Files
Create: `docs/android-play.md`, `apps/web/src/shared/androidGuide.test.ts`
Edit: `README.md`
Touch nothing else.

## Pattern to follow
README: the `## iOS app` section (tone, link style, relative links). Test file: `apps/web/src/shared/privacy.test.ts`. Existing docs under `docs/` for tone (English, short).

## Test setup
Plain Node: no mocks. `readFileSync(resolve(process.cwd(), '../../docs/android-play.md'), 'utf8')` (Vitest's cwd is `apps/web`). Header: `// spec: android-app (Maintainer guide for Google Play) — change play-store-twa`.

- `Guide lists the steps in order`: the indices of the headings `## 2.`, `## 3.`, `## 4.`, `## 5.`, `## 6.`, `## 7.`, `## 8.`, `## 9.`, `## 10.` (each found by `indexOf` of the text `\n## N.`) are all found (not -1) and strictly increasing.
- `Guide covers Play's App content`: cut the section from `## 5. App content` to the next `\n## `; it contains each of: `Privacy policy`, `https://<pages-host>/privacy`, `Data safety`, `name`, `email`, `profile photo`, `body metrics`, `Health and fitness`, `uploaded photos`, `push subscription`, `Content rating`, `Target audience`, `Health apps declaration`.
- `Guide explains the 12-tester rule is not about the group`: the file contains the exact C9 sentence for the 12-tester rule.

## Steps
1. Write the three tests named as the scenarios; run them and see them fail. Commit: `test(FB-4): android guide`
2. Write the guide and the README section; run until green; run the type check. Commit: `feat(FB-4): android play guide and README section`

## Commands
Test: `npm test -w @calis/web -- src/shared/androidGuide.test.ts` · Type check: `npm run typecheck -w @calis/web`

## Reach
None (documents only). QE reads `docs/android-play.md` and `README.md` as a rendered markdown file.

## Acceptance (QE checks each line)
- [ ] H1 is `# Android app on Google Play (internal testing)` and the H2 list matches C9 exactly, in order, including the heading `## Play's 12-tester rule`.
- [ ] The two exact sentences (target API level, asset links fingerprints) and the 12-tester sentence appear verbatim (grep each).
- [ ] The `keytool` and the three `npx @bubblewrap/cli@1.28.1` commands appear as written.
- [ ] The README has `## Android app` between `## iOS app` and `## Workflow for every change`; two sentences; both links resolve to existing files.
- [ ] The guide's `## 9. Check on a phone` lists M4, M5, M7 to M14 (ten steps).
- [ ] M18 (manual, maintainer): not run by QE; the QE report says "M18 open".
- [ ] `git diff --stat` shows only the files in this card.

## Rules that apply
- Documents in English; Vietnamese UI labels quoted exactly (`Đăng nhập bằng Google`, `Bật thông báo`, `Lịch`).
- No committed secret, host or fingerprint: `<pages-host>` stays a literal placeholder.
- Relative links only (see `knowledge/` link rule).
