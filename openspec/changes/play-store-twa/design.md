# Design: play-store-twa

## Context

See `proposal.md` (Why) and `specs/android-app/spec.md` (14 requirements, 35 scenarios). Gate 1 answers are in `spec-review.md` and `knowledge/decisions/android-app.md`. The architecture decisions are in `knowledge/decisions/android-shell.md`.

Facts this design rests on, as read on 2026-12-21:

- **Manifest.** `apps/web/public/manifest.webmanifest` has a single icon: `/icon.svg`, `sizes: "any"`, `purpose: "any maskable"`. `icon.svg` is a 512 viewBox with `<rect … rx="112" fill="#1D6A4F"/>`, so its corners are transparent.
- **Vite copies dot-folders.** Checked with this repo's Vite: `vite build` copies `public/.well-known/` and `public/_headers` into `dist/`.
- **Vite preview serving.** `vite preview` answers as follows:
  - `/.well-known/assetlinks.json` → `200 application/json`
  - `/privacy.html` and `/privacy` → `200 text/html`, the privacy page
  - an unknown path such as `/nope.json` → `200 text/html`, the app's `index.html` (SPA fallback)
  
  So "not the app page" is a meaningful assertion.
- **Cloudflare Pages.** It redirects `/privacy.html` to `/privacy` with a 308 (pretty URLs). Without a top-level `404.html` it serves `index.html` for unknown paths, and it serves `.json` as `application/json`.
- **Bubblewrap 1.28.1.**
  - Its template targets API 36.
  - `enableNotifications: true` adds `POST_NOTIFICATIONS`, `DelegationService` and `NotificationPermissionRequestActivity`.
  - `fallbackType` is `customtabs` or `webview`.
  - Icons and the web manifest are fetched over HTTP(S) and must answer with an `image/*` content type. Local files are not accepted.
  - `bubblewrap update` regenerates the Gradle project from `twa-manifest.json`.
- **No JDK here.** The agent machine has no JDK, so no dev or QE can build an Android bundle. Building is the maintainer's job.

**Q1: design against `main` after `change/ios-app-testflight` is merged.** This branch is rebased on that `main` before the TL cuts cards. Files that both changes touch:

| File | The iOS change did | This change does |
|---|---|---|
| `apps/web/public/privacy.html` | iOS sentence, an iPhone token bullet, an APNs sentence | one Android sentence after the iOS sentence |
| `apps/web/src/shared/privacy.test.ts` | created it (one iOS test) | adds one test and a `// spec:` line |
| `.gitignore` | added `dist-ios/` | adds the key and Android lines |
| `apps/web/package.json` | added `build:ios` and Capacitor dependencies | adds the `icons:android` script |
| `README.md` | added the `## iOS app` section | adds the `## Android app` section after it |
| `knowledge/index.md`, `knowledge/log.md`, `knowledge/domain/glossary.md` | added rows at the end | PO and SA rows, uncommitted in the working tree, added at the end. Expect a trivial conflict on rebase: keep both. |

`apps/ios/scripts/icons.mjs` exists only after the rebase. It is the file to imitate for icon generation.

## Goals / Non-Goals

**Goals**
- One exact contract for the install files:
  - the web manifest, the icon PNGs, `assetlinks.json`, `_headers`
  - the Android `twa-manifest.json`
  - the asset links check command
  - one privacy sentence
  - the `.gitignore` lines
  - the guide
- Build and test all of it without a JDK, on the existing Vitest and Playwright setup.

**Non-Goals**
- No change to any screen, rule, migration, RPC, Edge Function, `sw.js`, `index.html` or `src/` runtime code.
- No committed Gradle project, signing key, `.aab` or `.apk`.
- No new npm dependency.
- No deploy, upload, tester invite or Play Console action by the team.
- No `[proto]` part: nothing on screen and no trial data changes, so the prototype, the demo and visual parity are untouched.

## Decisions

1. **Packaging: a Bubblewrap TWA, with only `twa-manifest.json` committed** (`android-shell.md` §1).
   - Rejected: committing the generated Gradle project (nobody here can build or review it); Capacitor (rebuild per web change, contradicts A1); PWABuilder (third-party service).
2. **Target API 36, minimum 24** (`android-shell.md` §2).
3. **Status-bar icon from `/icon-monochrome-512.png`; `sw.js` unchanged** (`android-shell.md` §3).
4. **Fallback `customtabs`, never `webview`.** In a WebView, Google refuses OAuth (`disallowed_useragent`), and Q6 says a phone without Chrome opens with an address bar.
   - Rejected: `webview`. The app would open, but sign-in would fail.
5. **Notification delegation on.** With `enableNotifications: true`, the page's `Notification.requestPermission()` in `push.ts` (reached only from `Bật thông báo`) makes android-browser-helper ask Android's `POST_NOTIFICATIONS` once. Opening the app asks nothing.
   - Targeting API 36 (≥ 33) means Android does not prompt on its own when a channel is created. This keeps the web-push rule "asked only after a tap".
   - The TWA shares Chrome's storage, service worker and push subscription for the origin. A member already subscribed in Chrome sees `Bật` and gets one notification.
   - Rejected: off. The site's notifications would come from "Chrome" with Chrome's icon and could not open the app.
6. **The placeholder fingerprint is 32 pairs of `00`.** It has the valid SHA-256 form, so `npm run check` and the form test pass with it. It is also unmistakable, so the separate check rejects it by value.
   - Rejected: a non-hex marker such as `REPLACE_ME`. It would break the form test, or force that test to skip the placeholder.
7. **The asset links check is `npm run check:assetlinks`** (root `package.json`), which runs `node apps/web/scripts/check-assetlinks.mjs [path]`. It is not part of `npm run check`.
   - Plain Node ESM: no build step and no dependency.
   - Rejected: a Vitest test, which would run inside `npm run check` and fail it while the placeholder is legitimately present.
8. **Icons: generated once by a Playwright script and committed as PNGs.** This follows `apps/ios/scripts/icons.mjs`. Chromium renders `icon.svg` exactly, and `@playwright/test` is already a dev dependency of `@calis/web`.
   - Rejected: `sharp` or another image library, which is a new dependency.
9. **`_headers` forces `Content-Type: application/json` on `/.well-known/assetlinks.json`.** That pins on Cloudflare Pages what Android's verifier needs, and costs one static file.
   - Rejected: relying on the default MIME type (it works today but is unpinned).
10. **The privacy URL given to Google Play is `https://<pages-host>/privacy`**, the final URL after Cloudflare's redirect, so Play never meets a 308. No file is renamed and no redirect rule is added.
    - Rejected: a `_redirects` rule, which changes nothing a user sees.
11. **Built-site scenarios are tested with Playwright against `vite build` + `vite preview`** on port 5181. They run as a third `webServer` in `playwright.config.ts`, with the build written to `apps/web/dist-e2e/`.
    - Rejected: Vitest calling Vite's JS API, which runs a full build inside `npm run check` on every run.

## Contract

### C1. `apps/web/public/manifest.webmanifest` (whole file after the change)

```json
{
  "name": "Calis Lê Văn Tám",
  "short_name": "Calis LVT",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#EDF0EB",
  "theme_color": "#1D6A4F",
  "lang": "vi",
  "icons": [
    { "src": "/icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" },
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

No other field is added: no `id`, no `scope`, no `monochrome` entry. `icon.svg` itself is not edited.

### C2. Icon files and `apps/web/scripts/android-icons.mjs`

Run it with `npm run icons:android -w @calis/web`. The script is `"icons:android": "node scripts/android-icons.mjs"` in `apps/web/package.json`. Imitate `apps/ios/scripts/icons.mjs`:
- Read `public/icon.svg`.
- Launch Chromium from `@playwright/test`.
- Set the viewport to the output size with `deviceScaleFactor: 1`.
- Set the page content to a page of exactly that size, with the SVG in an absolutely positioned box.
- Screenshot it with `clip` set to the full square.

| File (in `apps/web/public/`) | Size | Page background | SVG box | SVG source | Screenshot |
|---|---|---|---|---|---|
| `icon-192.png` | 192x192 | transparent | 192 at (0,0) | `icon.svg` as is | `omitBackground: true` |
| `icon-512.png` | 512x512 | transparent | 512 at (0,0) | `icon.svg` as is | `omitBackground: true` |
| `icon-maskable-512.png` | 512x512 | `#1D6A4F` | 410 at (51,51), 80% centred | `icon.svg` as is | `omitBackground: false` |
| `icon-monochrome-512.png` | 512x512 | transparent | 512 at (0,0) | `icon.svg` with the `<rect …/>` element removed and every `#EDF0EB` replaced by `#FFFFFF` | `omitBackground: true` |

Notes:
- **Maskable safe zone.** At 80% the artwork reaches at most about 154 px from the centre, inside the 204.8 px safe radius. The transparent rounded corners of the scaled `rect` sit on a `#1D6A4F` page, so the whole square is opaque `#1D6A4F`.
- **The monochrome icon is not in the web manifest.** It is served only for `twa-manifest.json`'s `monochromeIconUrl`.
- **The PNGs are committed.** The script runs again only when `icon.svg` changes.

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

Rules for the fingerprints:
- **Order.** The first fingerprint is always the Play app-signing key's SHA-256. A second, optional one is the upload key's SHA-256, for sideloaded test builds.
- **Labels.** JSON has no comments, so the guide (C9) and the check's output (C5) name which key each one is.
- **Who fills it in.** The maintainer replaces the placeholder after the first upload (guide step 7). It is a one-line commit that is deployed with consent.

### C4. `apps/web/public/_headers` (new)

```
/.well-known/assetlinks.json
  Content-Type: application/json
```

### C5. Asset links check: `apps/web/scripts/check-assetlinks.mjs`

Root `package.json` gets one script: `"check:assetlinks": "node apps/web/scripts/check-assetlinks.mjs"`. The `check` script is **not** changed.

Interface: `node apps/web/scripts/check-assetlinks.mjs [file]`. The default `file` is `apps/web/public/.well-known/assetlinks.json`, resolved from the repository root. The repository root is the script's directory `../../..`, so the result does not depend on the current working directory.

Validation, in order. On the first failure the script prints one line to stderr and exits 1:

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

`<n>` is 1-based. On success the script prints `assetlinks: <file>: ok (1 Play app-signing key)` or `assetlinks: <file>: ok (1 Play app-signing key, 1 upload key)` to stdout and exits 0.

### C6. `apps/android/twa-manifest.json` (new; the only committed file under `apps/android/`)

```json
{
  "packageId": "vn.calislvt.app",
  "host": "<pages-host>",
  "name": "Calis Lê Văn Tám",
  "launcherName": "Calis LVT",
  "display": "standalone",
  "themeColor": "#1D6A4F",
  "themeColorDark": "#1D6A4F",
  "navigationColor": "#1D6A4F",
  "navigationColorDark": "#1D6A4F",
  "navigationDividerColor": "#1D6A4F",
  "navigationDividerColorDark": "#1D6A4F",
  "backgroundColor": "#EDF0EB",
  "enableNotifications": true,
  "startUrl": "/",
  "iconUrl": "https://<pages-host>/icon-512.png",
  "maskableIconUrl": "https://<pages-host>/icon-maskable-512.png",
  "monochromeIconUrl": "https://<pages-host>/icon-monochrome-512.png",
  "splashScreenFadeOutDuration": 300,
  "signingKey": { "path": "./upload.jks", "alias": "upload" },
  "appVersionCode": 1,
  "appVersion": "1",
  "shortcuts": [],
  "generatorApp": "bubblewrap-cli",
  "webManifestUrl": "https://<pages-host>/manifest.webmanifest",
  "fallbackType": "customtabs",
  "features": {},
  "alphaDependencies": { "enabled": false },
  "enableSiteSettingsShortcut": true,
  "isChromeOSOnly": false,
  "isMetaQuest": false,
  "fullScopeUrl": "https://<pages-host>/",
  "minSdkVersion": 24,
  "orientation": "default",
  "fingerprints": [],
  "additionalTrustedOrigins": [],
  "retainedBundles": []
}
```

How `<pages-host>` works:
- `<pages-host>` is a literal placeholder. It is replaced everywhere, by one find-and-replace, with the exact `*.pages.dev` host the stakeholder gives (Q3), for example `abc.pages.dev`: no scheme and no slash.
- Left as it is, it makes every URL invalid, so Bubblewrap fails loudly instead of building an app for the wrong site.
- If the orchestrator already has the exact host when the card is cut, the dev writes it in directly.

`appVersionCode` and `appVersion` are raised by `bubblewrap update` for each new upload (guide step 12), and the changed file is committed.

### C7. `.gitignore` additions (append after the last existing line)

```
# Android (change play-store-twa): signing keys never committed; Gradle project generated by Bubblewrap
*.keystore
*.jks
key.properties
apps/android/*
!apps/android/twa-manifest.json

# Built site for the asset-file e2e checks
apps/web/dist-e2e/
```

### C8. `apps/web/public/privacy.html` (after the rebase)

The first `<p>` after `<p class="muted">…</p>` ends with `Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple.` Append one space and the Android sentence inside the same `<p>`:

`… cài qua TestFlight của Apple. Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm.</p>`

Nothing else changes. The `cập nhật ngày 17/12/2026` line also stays as it is, because the spec says the rest of the page is unchanged.

### C9. Guide `docs/android-play.md` (new, English, Vietnamese UI labels quoted)

H1: `# Android app on Google Play (internal testing)`. The H2 headings are exactly these, in this order. Tests find them by text.

1. `## Before you start` covers:
   - Prerequisites: this change merged and the site deployed (asked first), so that `https://<pages-host>/manifest.webmanifest` and the four icons are live. Bubblewrap downloads them.
   - Replace `<pages-host>` in `apps/android/twa-manifest.json`.
   - Toolchain: `npx @bubblewrap/cli@1.28.1 doctor`, which on first run offers to install the JDK and Android SDK into `~/.bubblewrap`.
   - **Target API level.** Use exactly this sentence: `This build targets API level 36 (Android 16); check Play Console's target API requirement before every upload and move to a newer pinned Bubblewrap when it rises.`
   - The A4 advice: keep either the Chrome-installed web app or the Android app on a phone, not both.
2. `## 1. Play Console account and verification`: one-time 25 USD, identity verification, Android-device verification, and the stakeholder as owner.
3. `## 2. Upload key and its backup`:
   - Create the key with `keytool -genkeypair -v -keystore apps/android/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`. `keytool` is in the Bubblewrap JDK.
   - Keep the password and a copy in a password manager, plus one offline copy (Q2).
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
10. `## 9. Check on a phone`: the checklist M4, M5, M7–M14 from the test strategy below, in plain steps (SA review tests (a)–(g)). A part that fails is used through the web version (Q6).
11. `## 10. Invite testers`: an email list, the members' Gmail addresses, and the opt-in link shared in the group chat.
12. `## 11. Add a tester`: add the Gmail to the list and send the opt-in link. No new build is needed. This is how the 11th or 12th member joins.
13. `## 12. Ship a new Android build`: needed only when `twa-manifest.json`, the icons or Bubblewrap change. Run `npx @bubblewrap/cli@1.28.1 update` (raises `appVersionCode`), then `build`, upload, and commit `twa-manifest.json`. Web changes need no new build.
14. `## Play's 12-tester rule`. Use exactly this sentence: `Play's "12 testers for 14 days" rule applies only to production access for new personal accounts; it is out of scope here and is not about the group's 12 members. Internal testing allows up to 100 testers.`

### C10. `README.md`

Add a section `## Android app` immediately before `## Workflow for every change`, that is after `## iOS app`. It has two sentences: the Android app is a Trusted Web Activity of the live site (`knowledge/decisions/android-shell.md`), and every step is in `docs/android-play.md` and needs the maintainer.

### C11. `apps/web/playwright.config.ts`

Append a third entry to `webServer`:

```ts
{
  command: 'npx vite build --outDir dist-e2e --emptyOutDir --logLevel warn && npx vite preview --outDir dist-e2e --port 5181 --strictPort',
  url: 'http://localhost:5181/manifest.webmanifest',
  reuseExistingServer: !process.env.CI,
  timeout: 180_000,
}
```

No `VITE_LOCAL_DB` and no Supabase variables: the test reads static files only.

### UI states

There are no touched screens. Loading, empty, error, disabled and unsaved-input behaviour are those of the web app in Chrome, unchanged. That includes Android killing a backgrounded TWA, which loses unsaved input exactly as a Chrome tab does. No network shows Chrome's own offline screen (A3).

### Data, RPC, RLS, seed

None.

## Module map

There are four independent parts in wave 1, with disjoint files. Part E follows in wave 2, after the TL merges A–D, because it reads files from A, B and C.

| Part | Files (create or edit) | Imitate | Test file (spec header) |
|---|---|---|---|
| **A · icons + manifest** `[ui]` | create `apps/web/scripts/android-icons.mjs`; create `apps/web/public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-monochrome-512.png` (generated by the script); edit `apps/web/public/manifest.webmanifest` (C1); edit `apps/web/package.json` (add `icons:android` after `icons:sync`) | `apps/ios/scripts/icons.mjs` | create `apps/web/src/shared/androidIcons.test.ts` |
| **B · asset links + check** `[ui]` | create `apps/web/public/.well-known/assetlinks.json` (C3), `apps/web/public/_headers` (C4), `apps/web/scripts/check-assetlinks.mjs` (C5); edit root `package.json` (add `check:assetlinks` after `check:knowledge`) | `scripts/okf_check.py` (a standalone checker with exit codes); for the test, `apps/web/src/shared/privacy.test.ts` (reads a file with `node:fs`) | create `apps/web/src/shared/assetLinks.test.ts` |
| **C · repo, privacy, TWA manifest** `[ui]` | edit `.gitignore` (C7); edit `apps/web/public/privacy.html` (C8); create `apps/android/twa-manifest.json` (C6) | the iOS `privacy.html` edit | edit `apps/web/src/shared/privacy.test.ts` (add one test after the test `Privacy page mentions the iOS app and its notification token`); create `apps/web/src/shared/androidRepo.test.ts` |
| **D · guide** docs | create `docs/android-play.md` (C9); edit `README.md` (C10) | `README.md` section `## iOS app` | create `apps/web/src/shared/androidGuide.test.ts` |
| **E · built-site and cross-file checks** `[e2e]`, wave 2 | edit `apps/web/playwright.config.ts` (C11); create `apps/web/e2e/android-files.spec.ts`; create `apps/web/src/shared/androidCross.test.ts` | `apps/web/e2e/app-shell.spec.ts` (header, imports) | the two files named here |

**Mocks.** All new Vitest files are plain Node file reads. They mock no module and render no tree. They read files with `readFileSync(resolve(process.cwd(), …))`, where Vitest's cwd is `apps/web` (as in `privacy.test.ts`), so the repo root is `resolve(process.cwd(), '../..')`.
- PNG reads use `PNG.sync.read` from `pngjs`, already a dev dependency of `@calis/web`.
- Git and Node calls use `execFileSync` from `node:child_process`.

**Test file headers** follow the existing style: `// spec: android-app (<requirement names>) — change play-store-twa`. The `privacy.test.ts` edit adds a second `// spec:` line: `// spec: android-app (Privacy page names the Android app) — change play-store-twa`.

TL at close: `knowledge/product/overview.md`, `knowledge/log.md`, and `CLAUDE.md` (the commands table gets `npm run check:assetlinks` and `npm run icons:android -w @calis/web`). `docs/ui-spec.md` is unchanged.

## Test strategy

Commands:
- Wave-1 cards: `npm test -w @calis/web -- src/shared/<file>`
- Part E: `npm run e2e -w @calis/web -- --workers=1 e2e/android-files.spec.ts`
- Integration: `npm run check`, then `npm run e2e -w @calis/web -- --workers=1`, then `npm run check:assetlinks`. The last one is **expected to fail** with the placeholder message until guide step 7.

| Scenario | Layer · file | What the test asserts |
|---|---|---|
| Manifest lists PNG icons 192 and 512 | e2e · `android-files.spec.ts` | GET `http://localhost:5181/manifest.webmanifest`, parse; every C1 field; entries `192x192` and `512x512` `image/png` `any` |
| SVG icon is no longer maskable | e2e · same | `/icon.svg` entry has purpose `any`; no entry's purpose has both `any` and `maskable` words |
| Every manifest icon is served at its stated size | e2e · same | for each `src`: 200, content-type starts with `image/`; for PNGs, `PNG.sync.read(body)` width × height equals `sizes` |
| Manifest lists a maskable icon | e2e · same | exactly one entry with purpose `maskable` alone, PNG, size ≥ 512 |
| Maskable icon background fills the square | unit · `androidIcons.test.ts` | read `public/icon-maskable-512.png`; 512×512; the 4 corners and every pixel with distance from (255.5,255.5) > 204.8 have alpha 255 and RGB within ±2 of (0x1D,0x6A,0x4F) |
| Built site serves asset links as JSON | e2e · `android-files.spec.ts` | `existsSync('dist-e2e/.well-known/assetlinks.json')`; GET with `maxRedirects: 0` → 200, content-type starts with `application/json`, body does not contain `<div id="root">`; parsed shape as in C3 (one statement, relation, namespace, a package name, ≥ 1 fingerprint) |
| Fingerprints have the SHA-256 form | unit · `androidCross.test.ts` | every fingerprint in the committed file matches C5 rule 7; `docs/android-play.md` contains the C9 sentence naming the two keys |
| Placeholder fingerprint fails the asset links check | unit · `assetLinks.test.ts` | `execFileSync(process.execPath, [script])` on the committed file throws; status 1; stderr contains `is a placeholder` and `assetlinks.json` |
| Project check ignores the placeholder | unit · same | root `package.json` `scripts.check` does not contain `assetlinks`; the committed file still holds the placeholder |
| Real fingerprint passes the asset links check | unit · same | write C3 with the fingerprint `AB:` repeated to 32 pairs into `os.tmpdir()`; run the script with that path; exit 0, stdout contains `ok (1 Play app-signing key)` |
| Tester opens the Android app without an address bar | unit guard · `androidCross.test.ts` + **M4** | `twa-manifest.json` `packageId` equals assetlinks `package_name`; `display` `standalone`; `host` is `<pages-host>` or matches `^[a-z0-9-]+\.pages\.dev$`; every URL field starts with `https://${host}/` |
| Phone without usable Chrome | unit guard · `androidRepo.test.ts` + **M8** | `twa-manifest.json` `fallbackType === "customtabs"` |
| Member turns on notifications in the Android app | unit guard · `androidRepo.test.ts` + **M11** | `enableNotifications === true` and `monochromeIconUrl` ends with `/icon-monochrome-512.png` |
| Privacy page opens without signing in | e2e · `android-files.spec.ts` | for `/privacy.html` and `/privacy` on :5181: 200, the page shows heading `Chính sách quyền riêng tư` and `helenvo789@gmail.com`, no button `Đăng nhập bằng Google` |
| Privacy page names the Android app | unit · `privacy.test.ts` | the HTML contains the iOS sentence immediately followed by `' ' +` the Android sentence; the iOS test's strings are still present (the existing test also still passes) |
| Key files are ignored by git | unit · `androidRepo.test.ts` | `git check-ignore -q android.keystore upload.jks key.properties apps/android/upload.jks`, run from the repo root, exits 0 |
| No key file is tracked | unit · same | `git ls-files` has no line ending in `.keystore` or `.jks` |
| Guide lists the steps in order | unit · `androidGuide.test.ts` | the indices of the C9 headings `## 2.` … `## 10.` in the file are strictly increasing |
| Guide covers Play's App content | unit · same | the `## 5. App content` section contains every phrase in C9 item 6 |
| Guide explains the 12-tester rule is not about the group | unit · same | contains the exact C9 sentence |
| Web journeys still pass | e2e · whole suite | integration run of `npm run e2e -w @calis/web -- --workers=1`, all green; no new test |

Manual checks. The QE counts these as manual by design; they need a real phone, Play Console or production, which no automated test can reach.

| # | Scenario | How |
|---|---|---|
| M1 | Maskable icon survives a round mask | Open `apps/web/public/icon-maskable-512.png` in a page with `clip-path: circle(40%)`, take a screenshot, and look: the whole drawing is visible and no corner is transparent |
| M2 | Member installs the web app from Chrome | phone, production |
| M3 | Production site serves asset links as JSON | `curl -sI` after deploy (guide step 8) |
| M4 | Tester opens the Android app without an address bar | phone, after step 8 |
| M5 | Asset links mismatch shows the address bar | phone, before step 8 (the placeholder is live) |
| M6 | Same group data as the web app | phone and a browser |
| M7 | No network opens as in Chrome today | phone in airplane mode |
| M8 | Phone without usable Chrome | phone with Chrome disabled in Settings |
| M9 | Member signs in with Google in the Android app | phone |
| M10 | Non-member in the Android app sees only the code entry | phone, a Google account outside the group on the tester list |
| M11 | Member turns on notifications in the Android app | phone; also note how the large icon looks (`android-shell.md` §3) |
| M12 | No permission prompt when the Android app opens | phone, fresh install |
| M13 | Notification tap opens the Android app | phone, app closed |
| M14 | Both installs on one phone give one notification | phone with both installed |
| M15 | Tester on the list installs from the opt-in link | Play |
| M16 | Account not on the tester list cannot install | Play, second account |
| M17 | Twelfth member is added as a tester | Play |
| M18 | Maintainer builds and uploads from the guide | maintainer's machine with a JDK |

M2–M18 are done by the stakeholder after the merge and deploy he consents to. The TL's report lists them as open until he reports back. That matches the requirement "Testers invited only after asset links match".

## Risks / Trade-offs

- **[The deploy before the first build is easy to miss]** → Bubblewrap needs the live icons, so this change must be deployed before guide step 3. C9 `## Before you start` makes that a prerequisite. The spec's step order (key … deploy … invite) is kept, and the later deploy is the one that carries the real fingerprint.
- **[The change cannot be archived when the code is merged]** → The BR says it is done only after the real fingerprint is deployed. The TL closes the code part and reports M2–M18 and the fingerprint commit as open stakeholder steps. The fingerprint is a one-line follow-up commit that is asked first.
- **[An unknown host is baked into the build]** → The `<pages-host>` placeholder is invalid on purpose (C6). The orchestrator should ask the stakeholder for the exact host. With the host known, Part C writes it directly.
- **[A Bubblewrap or Play target-level drift]** → Bubblewrap is pinned to 1.28.1. Guide `## Before you start` has the target API sentence. Upgrading means a new decision line in `android-shell.md`.
- **[The upload key is committed by accident]** → C7 ignores `*.jks`, `*.keystore` and `key.properties` anywhere and everything under `apps/android/` except the manifest. Two tests enforce it.
- **[The Playwright run gets slower]** → The third web server adds one production `vite build` per e2e run, about 15–30 s, and it is reused locally. Accepted: it is the only honest way to test "the built site".
- **[npm workspaces pick up `apps/android`]** → `apps/*` matches only folders with a `package.json`, and `apps/android` has none. The integration QE confirms that `npm ci` and `npm run check` behave as before.
- **[SVG notification icon on Android]** → If it does not render, the badge still shows (from the monochrome icon), and a follow-up BR changes `sw.js` (`android-shell.md` §3).
- **[Rebase conflicts]** → See the Q1 table. Only the knowledge rows conflict, and only trivially (keep both).

## Migration Plan

1. The orchestrator gets consent and merges `change/ios-app-testflight` into `main`. This branch is then rebased on it. The working-tree knowledge edits and `openspec/changes/play-store-twa/` are committed first.
2. The TL cuts cards: A–D in wave 1 and E in wave 2. The team merges into `change/play-store-twa`, and the integration QE runs.
3. Merging into `main` and deploying are asked first. After that, the stakeholder follows `docs/android-play.md` steps 1–12. The fingerprint commit (step 7) is a separate small commit, and its deploy is asked first.
4. **Rollback:**
   - **Web.** Revert this change's commit. The manifest goes back to one SVG icon; the extra files are harmless if left.
   - **Android.** In Play Console, stop the internal testing release and remove the testers. Removing `assetlinks.json` from the site makes installed apps show the address bar, but they keep working. The package name cannot be reused for a different app, so keep the app entry.

## Open Questions

- The exact `*.pages.dev` host (Q3). It can be filled in at card time or by the maintainer before step 3. It changes no spec or part.
