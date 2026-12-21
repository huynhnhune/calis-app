## 1. FB-1 · dev-1 · [ui] Android icons and web manifest
- [x] 1.1 Tests written and seen failing (Maskable icon background fills the square)
- [x] 1.2 Implementation green (icons script, four PNGs, manifest C1, `icons:android` script)
- [x] 1.3 QE passed (qe-2), including M1 (Maskable icon survives a round mask)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-2 · [ui] Asset links file, headers and check script
- [x] 2.1 Tests written and seen failing (Placeholder fingerprint fails the asset links check; Project check ignores the placeholder; Real fingerprint passes the asset links check)
- [x] 2.2 Implementation green (`assetlinks.json`, `_headers`, `check-assetlinks.mjs`, `check:assetlinks`)
- [x] 2.3 QE passed (qe-1)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-3 · [ui] Git ignore, privacy sentence and TWA manifest
- [x] 3.1 Tests written and seen failing (Privacy page names the Android app; Key files are ignored by git; No key file is tracked; Phone without usable Chrome; Member turns on notifications in the Android app)
- [x] 3.2 Implementation green (`.gitignore`, `privacy.html`, `twa-manifest.json`)
- [x] 3.3 QE passed (qe-1)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-3 · docs Maintainer guide for Google Play
- [x] 4.1 Tests written and seen failing (Guide lists the steps in order; Guide covers Play's App content; Guide explains the 12-tester rule is not about the group)
- [x] 4.2 Implementation green (`docs/android-play.md`, README `## Android app`)
- [x] 4.3 QE passed (qe-2)
- [x] 4.4 Merged by TL

## 5. FB-5 · dev-1 · [e2e] Built-site e2e checks (wave 2)
- [x] 5.1 Tests written and seen failing (Manifest lists PNG icons 192 and 512; SVG icon is no longer maskable; Every manifest icon is served at its stated size; Manifest lists a maskable icon; Built site serves asset links as JSON; Privacy page opens without signing in)
- [x] 5.2 Implementation green (third `webServer` on port 5181)
- [x] 5.3 QE passed (qe-2)
- [x] 5.4 Merged by TL

## 6. FB-6 · dev-2 · [ui] Cross-file checks (wave 2)
- [x] 6.1 Tests written and seen passing as guards, and shown able to fail (Fingerprints have the SHA-256 form; Tester opens the Android app without an address bar)
- [x] 6.2 Type check green
- [x] 6.3 QE passed (qe-1)
- [x] 6.4 Merged by TL

## 7. Close
- [x] 7.1 Integration test passed (qe-1 functional: `npm run check`; qe-2 experience: full e2e, Web journeys still pass)
- [x] 7.2 Overview, log, CLAUDE.md commands and UI spec checked
- [x] 7.3 Report written (the change is NOT archived: it is archived only after step 8.16, the real fingerprint deployed)

## 8. Stakeholder steps (manual, after merge and deploy he consents to; the BR counts the change done only after the real fingerprint is deployed)
- [ ] 8.1 M2 Member installs the web app from Chrome (phone, production)
- [ ] 8.2 M3 Production site serves asset links as JSON (`curl -sI` after deploy, guide step 8)
- [ ] 8.3 M4 Tester opens the Android app without an address bar (phone, after guide step 8)
- [ ] 8.4 M5 Asset links mismatch shows the address bar (phone, before guide step 8, placeholder live)
- [ ] 8.5 M6 Same group data as the web app (phone and a browser)
- [ ] 8.6 M7 No network opens as in Chrome today (airplane mode)
- [ ] 8.7 M8 Phone without usable Chrome (Chrome disabled in Settings)
- [ ] 8.8 M9 Member signs in with Google in the Android app
- [ ] 8.9 M10 Non-member in the Android app sees only the code entry
- [ ] 8.10 M11 Member turns on notifications in the Android app (note the large icon)
- [ ] 8.11 M12 No permission prompt when the Android app opens (fresh install)
- [ ] 8.12 M13 Notification tap opens the Android app (app closed)
- [ ] 8.13 M14 Both installs on one phone give one notification
- [ ] 8.14 M15 Tester on the list installs from the opt-in link; M16 account not on the list cannot install
- [ ] 8.15 M17 Twelfth member is added as a tester
- [ ] 8.16 M18 Maintainer builds and uploads from the guide; the real SHA-256 is committed in `assetlinks.json` and deployed (then archive)

### Open items from the FB-4 review (for PO/SA, not fixed in the merge)
- `docs/android-play.md` line 11 says to keep only one of the web app and the Android app on a phone, while M14 (guide step 9) says that with both installed one notification arrives. Both follow spec text (scenario "Both installs on one phone give one notification" and A4). PO/SA to decide which wording stays.
- `docs/android-play.md` step 9: the expected result of M5 and the line "used through the web version" are not plain enough for a non-developer maintainer. PO/SA to decide whether to reword.

### Open items from the FB-6 review (for PO/SA, not fixed in the merge)
- FB-6 card, Acceptance mutation step says to change one assetlinks fingerprint to lower case. The placeholder fingerprint is digits only, so that edit is a no-op. QE used a lowercase letter (`0a:`) instead, which fails the same regex. Reword the card wording in future cards.
- The phone part of "Tester opens the Android app without an address bar" stays manual (M4).

### Close status (2026-12-21)
- Integration passed. `openspec archive` was not run: the change stays active until 8.16 (real SHA-256 deployed). Items 8.1 to 8.16 are the stakeholder's.

### Open items from the FB-5 review (required at integration)
- Required integration check: run the existing app-shell journey (`npm run e2e -w @calis/web -- --workers=1 e2e/app-shell.spec.ts`) once ports 5179 and 5183 are free. qe-2 could not run it on FB-5 because node processes from another checkout, not started by the team, hold both ports. It is not a defect of FB-5; it confirms the appended 5181 `webServer` did not break the :5179 and :5183 servers.
