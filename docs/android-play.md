# Android app on Google Play (internal testing)

The Android app is a Trusted Web Activity (TWA) built with Bubblewrap from `apps/android`. It opens the live site full screen. Every step below needs the maintainer; the team does not deploy or upload anything.

## Before you start

- Prerequisites: this change merged and the site deployed (asked first), so that `https://<pages-host>/manifest.webmanifest` and the four icons are live. Bubblewrap downloads them.
- Replace `<pages-host>` in `apps/android/twa-manifest.json`.
- Toolchain: `npx @bubblewrap/cli@1.28.1 doctor`, which on first run offers to install the JDK and Android SDK into `~/.bubblewrap`.
- This build targets API level 36 (Android 16); check Play Console's target API requirement before every upload and move to a newer pinned Bubblewrap when it rises.
- Keep either the Chrome-installed web app or the Android app on a phone, not both.

## 1. Play Console account and verification

- Pay the one-time registration fee of 25 USD.
- Complete identity verification for the developer account.
- Complete Android-device verification.
- The stakeholder is the owner of the account.

## 2. Upload key and its backup

- Create the key with `keytool -genkeypair -v -keystore apps/android/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`. `keytool` is in the Bubblewrap JDK.
- Keep the password and a copy in a password manager, plus one offline copy.
- The file is git-ignored. Never commit it.
- A lost upload key is reset through Play support.

## 3. Build the Android bundle

```bash
cd apps/android
npx @bubblewrap/cli@1.28.1 update --skipVersionUpgrade   # first build only
npx @bubblewrap/cli@1.28.1 build
```

The output is `app-release-bundle.aab`.

## 4. First upload to internal testing

- Create the app in Play Console: default language Vietnamese, type app, price free.
- Turn on Play App Signing.
- Upload the `.aab` to the Internal testing track.

## 5. App content

Fill in every item under Play Console's App content page:

- Privacy policy: `https://<pages-host>/privacy`
- Data safety: declare `name`, `email`, `profile photo`, `body metrics` (declared as `Health and fitness`), `uploaded photos`, and `push subscription`.
- Content rating: complete the questionnaire.
- Target audience: set the audience for the app.
- Health apps declaration: answer it for the fitness data the app stores.

## 6. Copy the app-signing SHA-256

Play Console → Test and release → App integrity → App signing → "App signing key certificate" → SHA-256. Copy the value for step 7.

## 7. Fill in the asset links file

- Replace the placeholder in `apps/web/public/.well-known/assetlinks.json`. The first fingerprint is the Play app-signing key; an optional second fingerprint is the upload key.
- Then `npm run check:assetlinks` must print `ok`.

## 8. Deploy the site (asked first)

After the deploy, `curl -sI https://<pages-host>/.well-known/assetlinks.json` shows `200` and `content-type: application/json`.

## 9. Check on a phone

Run these steps on one phone first. A part that fails is used through the web version.

- M4 Open the app from its icon: there is no address bar, and the sign-in screen shows `Đăng nhập bằng Google`, or `Lịch` if you are already signed in.
- M5 (before step 8, while the placeholder is live) the address bar shows: asset links mismatch.
- M7 Turn on airplane mode: Chrome's own offline screen appears, as for the web app in Chrome.
- M8 Disable Chrome in Settings: the app still opens (with an address bar).
- M9 Sign in with Google works inside the app.
- M10 A Google account outside the group sees only the code entry.
- M11 Tap `Bật thông báo`: Android asks for the notification permission once, and a notification arrives. Note how the large icon looks.
- M12 A fresh install shows no permission prompt on open.
- M13 Tap a notification with the app closed: it opens the Android app.
- M14 With both the Chrome web app and the Android app installed, one notification arrives.

## 10. Invite testers

- Add the members' Gmail addresses to the tester email list in the Internal testing track.
- Share the opt-in link in the group chat.

## 11. Add a tester

Add the Gmail address to the list and send the opt-in link. No new build is needed. This is how the 11th or 12th member joins.

## 12. Ship a new Android build

Needed only when `twa-manifest.json`, the icons or Bubblewrap change.

1. Run `npx @bubblewrap/cli@1.28.1 update` (this raises `appVersionCode`).
2. Run `npx @bubblewrap/cli@1.28.1 build`.
3. Upload the new `.aab` to the Internal testing track.
4. Commit `twa-manifest.json`.

Web changes need no new build.

## Play's 12-tester rule

Play's "12 testers for 14 days" rule applies only to production access for new personal accounts; it is out of scope here and is not about the group's 12 members. Internal testing allows up to 100 testers.
