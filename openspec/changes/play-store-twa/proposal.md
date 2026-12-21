# Proposal: Android app through Google Play internal testing

## Why

The stakeholder asked whether the app can be deployed for Android ("app có deploy đc cho android không"), then to put it on Google Play ("bàn về việc đưa lên play store"). The audience is the group only: "Chỉ cho 10 người trong nhóm, dùng Internal testing track hoặc cài PWA trực tiếp, không cần listing công khai", with room to grow: "nếu có thêm thành viên mới khoảng 12 người thì sao". He has a Google account and asked the team to go ahead ("tôi có tài khoản google cứ tiến hành các bước tiếp theo").

## What Changes

- The web app becomes fully installable on Android straight from Chrome: a complete web app manifest with PNG icons at 192 and 512 px and a separate maskable PNG. The existing SVG icon changes from `any maskable` to `any`, since its rounded corners are transparent.
- An Android app package of the same web app is prepared for Google Play's **Internal testing** track: no public store listing; only the Google accounts on the tester list can install it.
- The production site serves a Digital Asset Links file at `/.well-known/assetlinks.json` that ties the site to the Android app, so the app opens the web app full screen without a browser address bar. The Play app-signing fingerprint appears in Play Console only after the first upload, so the order is: key, build, first upload, copy the SHA-256, fill it in, deploy (asked first), verify on a phone, then invite testers. No tester is invited, and the change is not done, until the deployed file holds that fingerprint. A separate command (not part of `npm run check`) fails while the placeholder is there.
- The privacy policy page already opens without signing in; this is kept, because Google Play asks for its URL (Cloudflare Pages may serve it as `/privacy`).
- A maintainer guide in `docs/` explains Play identity and device verification, the signing key, building, the step order above, App content (privacy URL, Data safety with body metrics as health and fitness data, content rating, target audience, Health apps declaration), the target API level, and adding a new member (for example the 11th or 12th) to the tester list. It also says Play's "12 testers for 14 days" rule is for production access only, out of scope, and not about the group's 12 members.
- No screen, rule or database change. The web app stays as it is, and installing the web app from Chrome stays a valid way in.

Packaging is a Trusted Web Activity (the Android app opens the live web app in Chrome), to be confirmed by the stakeholder in one line (A1).

## Capabilities

### New Capabilities
- `android-app`: how the group installs and uses the app on Android, either the web app installed from Chrome or the Play internal-testing app; the install files the site serves (manifest, icons, asset links), the public privacy page, the tester list, the signing key and the guide.

### Modified Capabilities
- none. Navigation, sign-in, notifications and every rule behave as today; the Android app shows the web app.

## Impact

- `apps/web/public/`: `manifest.webmanifest` completed; new PNG icons (192, 512, maskable); new `.well-known/assetlinks.json`; one Android sentence in `privacy.html` after the iOS sentence (A2 confirmed).
- Package name `vn.calislvt.app` (Q5) and the production `*.pages.dev` address (Q3) are fixed in the Android build: changing either later means a new app or a new build. The stakeholder gives the exact address before deploy.
- `docs/`: new Android and Google Play guide.
- `.gitignore`: signing key files must never be committed.
- Outside the repo, done by the stakeholder or confirmed with him first: the Google Play Console developer account (one-time registration fee, see Q4), creating the app, uploading, the tester list, deploying the site with the asset links file.
- The iOS change `ios-app-testflight` also edits `privacy.html`. Per Q1, `change/ios-app-testflight` merges into `main` first and `change/play-store-twa` is rebased on the new `main` before the SA's EA. That merge into `main` is a separate GATE 2 action and needs the stakeholder's own consent.

## Out of scope

- Creating or paying for the Play Console account, uploading a bundle, publishing any track, inviting testers: the stakeholder does these.
- A public Play Store listing, closed or open testing, production release, store screenshots and listing text.
- Merging into `main`, pushing, tagging, version bumps and deploying the site: asked first.
- Native Android features (native push through Firebase, native Google sign-in, offline bundle, widgets).
- Any change to screens, rules, notifications or the database; the iOS app and its branch.
- In-app account deletion (today deletion is by request within 30 days, as `privacy.html` says).

## Open questions

None. The stakeholder answered Gate 1 on 2026-12-21 (recommended option each); the answers are in `spec-review.md` and [knowledge/decisions/android-app.md](../../../knowledge/decisions/android-app.md):

- **Q1** Merge `change/ios-app-testflight` into `main` first, then rebase this change before the EA; that merge is a separate GATE 2 action with its own consent.
- **Q2** Play App Signing on; the upload key and its password in a password manager plus one offline copy.
- **Q3** The current `*.pages.dev` address; the stakeholder gives the exact address before deploy, and it is fixed in the Android build.
- **Q4** The stakeholder registers the Play Console account, pays the one-time 25 USD, verifies his identity and an Android device, owns the account and adds each tester's Gmail (up to 100).
- **Q5** Package name `vn.calislvt.app`.
- **Q6** Test on one phone first; a part that fails (Google sign-in or notifications) is used through the web version; no WebView, and a phone without Chrome opens in a browser with an address bar.
- **A1–A4** confirmed as written: Trusted Web Activity packaging; the privacy page names the Android app; no network shows what Chrome shows today; a member with both installs is advised to keep one.
