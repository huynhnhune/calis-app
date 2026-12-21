# FB-1 · Android icons and web manifest
Dev: dev-1 · QE: qe-2 · Wave: 1 · Lane: [ui] · Tasks: 1.1, 1.2, 1.3, 1.4 · Depends on: none

**Prerequisite (TL/orchestrator, before devs branch):** `change/play-store-twa` is rebased on a `main` that contains `change/ios-app-testflight`. Until then `apps/ios/scripts/icons.mjs` does not exist in this tree. Read it with `git show change/ios-app-testflight:apps/ios/scripts/icons.mjs` if it is still missing.

## Goal
Generate four PNG icons from `icon.svg` with a committed script, and make the web manifest list them (C1, C2).

## Scenarios (test names, exact)
- Maskable icon background fills the square (specs/android-app/spec.md) · new
- Maskable icon survives a round mask (specs/android-app/spec.md) · manual **M1**, done by QE-2 on a screenshot (no automated test)

The manifest scenarios (`Manifest lists PNG icons 192 and 512`, `SVG icon is no longer maskable`, `Every manifest icon is served at its stated size`, `Manifest lists a maskable icon`) are tested by FB-5 in wave 2 against the built site. This card only edits the manifest file.

## Contract (copied from design.md)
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
No other field is added (no `id`, `scope`, `monochrome`). `icon.svg` is not edited.

### C2. `apps/web/scripts/android-icons.mjs`
Script entry in `apps/web/package.json`: `"icons:android": "node scripts/android-icons.mjs"`. Run: `npm run icons:android -w @calis/web`. The script: read `public/icon.svg`; launch Chromium from `@playwright/test`; viewport = output size, `deviceScaleFactor: 1`; `setContent` a page of exactly that size with the SVG in an absolutely positioned box; `screenshot` with `clip` = full square.

| File (in `apps/web/public/`) | Size | Page background | SVG box | SVG source | Screenshot |
|---|---|---|---|---|---|
| `icon-192.png` | 192x192 | transparent | 192 at (0,0) | `icon.svg` as is | `omitBackground: true` |
| `icon-512.png` | 512x512 | transparent | 512 at (0,0) | `icon.svg` as is | `omitBackground: true` |
| `icon-maskable-512.png` | 512x512 | `#1D6A4F` | 410 at (51,51), 80% centred | `icon.svg` as is | `omitBackground: false` |
| `icon-monochrome-512.png` | 512x512 | transparent | 512 at (0,0) | `icon.svg` with the `<rect …/>` element removed and every `#EDF0EB` replaced by `#FFFFFF` | `omitBackground: true` |

The monochrome icon is not in the web manifest. The PNGs are committed (run the script once, commit the output).

## Files
Create: `apps/web/scripts/android-icons.mjs`, `apps/web/public/icon-192.png`, `apps/web/public/icon-512.png`, `apps/web/public/icon-maskable-512.png`, `apps/web/public/icon-monochrome-512.png`, `apps/web/src/shared/androidIcons.test.ts`
Edit: `apps/web/public/manifest.webmanifest`, `apps/web/package.json` (add `icons:android` right after the `icons:sync` line; touch no other line)
Touch nothing else. `apps/web/scripts/` does not exist yet: create it.

## Pattern to follow
`apps/ios/scripts/icons.mjs`: its `page(size, background, mark)` helper, the `chromium.launch()` / `setViewportSize` / `setContent` / `screenshot({ clip })` sequence and the `try/finally browser.close()`. For the test file header and file reading, copy `apps/web/src/shared/privacy.test.ts` (after the rebase): `readFileSync(resolve(process.cwd(), 'public/…'))`; Vitest's cwd is `apps/web`.

## Test setup
Plain Node file reads: no module mocks, no rendered tree. Header line: `// spec: android-app (Maskable icon) — change play-store-twa`. Read the PNG with `PNG.sync.read` from `pngjs` (already a dev dependency of `@calis/web`; see `apps/web/src/shared/` visual tests for an import example: `grep -rn "pngjs" apps/web/e2e apps/web/src`).

Test `Maskable icon background fills the square`: read `public/icon-maskable-512.png`; assert width and height are 512; for the 4 corner pixels and for every pixel whose distance from (255.5, 255.5) is greater than 204.8, alpha is 255 and R, G, B are each within ±2 of 0x1D, 0x6A, 0x4F.

## Steps
1. Write the test named as the scenario; run it and see it fail (no PNG yet). Commit: `test(FB-1): maskable icon fills the square`
2. Write `android-icons.mjs`, add the `icons:android` script, run `npm run icons:android -w @calis/web`, edit the manifest to C1, then run the test until green and run the type check. Commit the script, the four PNGs, the manifest and package.json together: `feat(FB-1): android icons and manifest`

## Commands
Test: `npm test -w @calis/web -- src/shared/androidIcons.test.ts` · Type check: `npm run typecheck -w @calis/web`

## Reach
None (no screen). For M1, QE-2 opens the file by URL on a dev server: `npm start`, then `http://localhost:5173/icon-maskable-512.png`.

## Acceptance (QE checks each line)
- [ ] `apps/web/public/manifest.webmanifest` equals C1 exactly: 4 icons in that order, `/icon.svg` purpose `any` only, no `any maskable` string anywhere in the file.
- [ ] The four PNGs exist and have these pixel sizes: `icon-192.png` 192x192, `icon-512.png` 512x512, `icon-maskable-512.png` 512x512, `icon-monochrome-512.png` 512x512 (read with `PNG.sync.read` or `file`).
- [ ] `icon-monochrome-512.png`: every non-transparent pixel is white (`#FFFFFF`), and at least one pixel is transparent (the green rounded square is gone).
- [ ] `icon-192.png` and `icon-512.png` have transparent corners (alpha 0 at pixel (0,0)).
- [ ] M1 (manual): a page with the maskable PNG under `clip-path: circle(40%)` is screenshotted and opened; the whole drawing is visible and no corner is transparent. Attach the screenshot path to the QE report.
- [ ] `apps/web/package.json` has `"icons:android": "node scripts/android-icons.mjs"` and `icons:sync` is unchanged.
- [ ] `git diff --stat` shows only the files in this card.

## Rules that apply
- No new npm dependency. No change to `icon.svg`, `sw.js`, `index.html` or `src/` runtime code.
- Prototype: no `[proto]` FB for this change (nothing on screen changes).
- Keep the repo's style: only the `// spec:` header comment in the test file.
