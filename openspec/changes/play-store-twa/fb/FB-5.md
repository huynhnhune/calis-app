# FB-5 · Built-site e2e checks (manifest, icons, asset links, privacy)
Dev: dev-1 · QE: qe-2 · Wave: 2 · Lane: [e2e] · Tasks: 5.1, 5.2, 5.3, 5.4 · Depends on: FB-1, FB-2, FB-3

Wave 2 starts after the TL has merged FB-1, FB-2, FB-3 and FB-4 into `change/play-store-twa`. This card reads the manifest and icons (FB-1), `assetlinks.json` and `_headers` (FB-2) and the privacy page (FB-3).

## Goal
Add a third Playwright web server that serves the built site on port 5181, and test the install files against it (C11).

## Scenarios (test names, exact)
- Manifest lists PNG icons 192 and 512 (specs/android-app/spec.md) · new
- SVG icon is no longer maskable (specs/android-app/spec.md) · new
- Every manifest icon is served at its stated size (specs/android-app/spec.md) · new
- Manifest lists a maskable icon (specs/android-app/spec.md) · new
- Built site serves asset links as JSON (specs/android-app/spec.md) · new
- Privacy page opens without signing in (specs/android-app/spec.md) · new
- Web journeys still pass (specs/android-app/spec.md) · integration run of the whole e2e suite; no new test (the dev runs only the new spec file; the TL's integration step runs everything)

## Contract (copied from design.md)
### C11. `apps/web/playwright.config.ts`
Append a third entry to `webServer` (after the Chakra prototype entry):
```ts
{
  command: 'npx vite build --outDir dist-e2e --emptyOutDir --logLevel warn && npx vite preview --outDir dist-e2e --port 5181 --strictPort',
  url: 'http://localhost:5181/manifest.webmanifest',
  reuseExistingServer: !process.env.CI,
  timeout: 180_000,
}
```
No `VITE_LOCAL_DB`, no Supabase variables: the tests read static files only. `dist-e2e/` is already git-ignored (FB-3).

### What each test asserts (base URL is absolute: `http://localhost:5181`)
| Test | Assertion |
|---|---|
| `Manifest lists PNG icons 192 and 512` | GET `/manifest.webmanifest`, parse JSON. `name` `Calis Lê Văn Tám`, `short_name` `Calis LVT`, `start_url` `/`, `display` `standalone`, `theme_color` `#1D6A4F`, `background_color` `#EDF0EB`, `lang` `vi`. Icons include `{type:'image/png', sizes:'192x192', purpose:'any'}` and the same for `512x512`. |
| `SVG icon is no longer maskable` | The `/icon.svg` entry has `purpose` equal to `any`; no entry's `purpose` split on spaces contains both `any` and `maskable`. |
| `Every manifest icon is served at its stated size` | For each icon `src`: GET, status 200, `content-type` starts with `image/`. For `image/png` entries: `PNG.sync.read(await response.body())` has `width` and `height` equal to the numbers in `sizes`. |
| `Manifest lists a maskable icon` | Exactly one entry whose `purpose` is exactly `maskable`; its `type` is `image/png`; its size (first number of `sizes`) is at least 512. |
| `Built site serves asset links as JSON` | `existsSync(resolve(process.cwd(), 'dist-e2e/.well-known/assetlinks.json'))` is true. GET `/.well-known/assetlinks.json` with `maxRedirects: 0`: status 200, `content-type` starts with `application/json`, body text does not contain `<div id="root">`. Parsed: an array of 1; `relation` equals `['delegate_permission/common.handle_all_urls']`; `target.namespace` `android_app`; `target.package_name` is a non-empty string; `sha256_cert_fingerprints` has at least 1 entry. |
| `Privacy page opens without signing in` | For `/privacy.html` and `/privacy`: `page.goto` status 200; heading `Chính sách quyền riêng tư` is visible; text `helenvo789@gmail.com` is on the page; no button named `Đăng nhập bằng Google`. |

Playwright's cwd is `apps/web` (the config's folder), so `process.cwd()` is `apps/web`.

## Files
Create: `apps/web/e2e/android-files.spec.ts`
Edit: `apps/web/playwright.config.ts` (append only the third `webServer` entry)
Touch nothing else.

## Pattern to follow
`apps/web/e2e/app-shell.spec.ts`: header line, `import { expect, test } from '@playwright/test';`, one `test('<scenario name>', async ({ page }) => …)` per scenario. These tests use the `request` fixture (not `openAs`, which needs trial mode on :5179). Header: `// spec: android-app (Install manifest with PNG icons, Maskable icon, Asset links tie the site to the Android app, Privacy page reachable without signing in) — change play-store-twa`. For `PNG` import, copy how `apps/web/e2e/visual-parity.spec.ts` imports `pngjs` (`grep -n pngjs apps/web/e2e/visual-parity.spec.ts`).

## Test setup
No mocks. The built site comes from the new `webServer`. `apps/web/e2e/tsconfig.json` must still type check; the typed JSON from `response.json()` may be cast to a small local type.

## Steps
1. Write the six tests named as the scenarios; run them and see them fail (no `webServer` yet, so connection refused). Commit: `test(FB-5): built site install files`
2. Add the `webServer` entry; run until green; run the type check. Commit: `feat(FB-5): serve the built site on 5181 for e2e`

## Commands
Test: `npm run e2e -w @calis/web -- --workers=1 e2e/android-files.spec.ts` · Type check: `npm run typecheck -w @calis/web`

## Reach
None (no click path; the tests request files and open two URLs).

## Acceptance (QE checks each line)
- [ ] The test names equal the six scenario names above, character for character.
- [ ] `playwright.config.ts` diff is exactly the appended `webServer` entry of C11 and nothing else.
- [ ] The run is green on a quiet machine, `--workers=1`. The first run builds the site (about 15 to 30 s); QE notes the duration.
- [ ] `apps/web/dist-e2e/` exists after the run and `git status` does not list it (ignored).
- [ ] QE runs the existing journeys once (`npm run e2e -w @calis/web -- --workers=1 e2e/app-shell.spec.ts`) to confirm the config change did not break the :5179 and :5183 servers.
- [ ] Privacy: at 390px width (the config default) the page text is readable in light theme; QE opens `http://localhost:5181/privacy.html` and notes the screenshot path.
- [ ] `git diff --stat` shows only the files in this card.

## Rules that apply
- Parallel Playwright runs time out when the Mac is busy: use `--workers=1`. A timeout is not a verdict; rerun once when the machine is quiet.
- Start servers in the background and stop them by task; never `pkill -f vite`.
- The rest of the web app is unchanged: do not touch `src/` or the other e2e specs.
